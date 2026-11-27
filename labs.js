// Interactive labs: wind tunnel, 3D orbit, CAD sketchpad (extracted from the old app.js)
document.addEventListener('DOMContentLoaded', () => {
    // 8. Aerodynamic Wind Tunnel Airfoil Simulator
    // ----------------------------------------------------------------------
    const tunnelCanvas = document.getElementById('wind-tunnel-canvas');
    const tunnelCtx = tunnelCanvas.getContext('2d');

    const polarCanvas = document.getElementById('airfoil-polar-canvas');
    const polarCtx = polarCanvas.getContext('2d');

    const selectProfile = document.getElementById('control-profile');
    const sliderAoA = document.getElementById('control-aoa');
    const sliderVelocity = document.getElementById('control-velocity');

    const txtAoA = document.getElementById('aoa-val');
    const txtVelocity = document.getElementById('velocity-val');

    const valCL = document.getElementById('val-cl');
    const valCD = document.getElementById('val-cd');

    const btnTunnelReset = document.getElementById('btn-tunnel-reset');
    const btnTunnelSnapshot = document.getElementById('btn-tunnel-snapshot');
    const tunnelStatus = document.getElementById('tunnel-status');

    // Visual State Variables
    let angleOfAttack = parseInt(sliderAoA.value);
    let windVelocity = parseInt(sliderVelocity.value);
    let wingProfile = selectProfile ? selectProfile.value : 'naca4412';
    let tunnelTime = 0;
    let streamParticles = [];
    const particleCount = 130;

    if (selectProfile) {
        selectProfile.addEventListener('change', (e) => {
            wingProfile = e.target.value;
            initTunnelParticles();
        });
    }

    sliderAoA.addEventListener('input', (e) => {
        angleOfAttack = parseInt(e.target.value);
        txtAoA.textContent = `${angleOfAttack > 0 ? '+' : ''}${angleOfAttack.toFixed(1)}°`;
    });

    sliderVelocity.addEventListener('input', (e) => {
        windVelocity = parseInt(e.target.value);
        txtVelocity.textContent = `${windVelocity} m/s`;
    });

    // Get parameters based on selected profile
    function getProfileParams() {
        switch(wingProfile) {
            case 'naca0012': // Symmetric
                return { camber: 0.0, zeroLiftCL: 0.0, stallAoA: 15, cdZero: 0.008 };
            case 'naca2412': // Moderate Camber
                return { camber: 0.09, zeroLiftCL: 0.22, stallAoA: 16, cdZero: 0.010 };
            case 'naca4412': // High Camber
            default:
                return { camber: 0.18, zeroLiftCL: 0.44, stallAoA: 18, cdZero: 0.014 };
        }
    }

    // Particle representation in fluid streamlines
    class FlowStreamline {
        constructor() {
            this.reset(true);
        }

        reset(randomX = false) {
            this.x = randomX ? Math.random() * tunnelCanvas.width : 0;
            this.y = Math.random() * tunnelCanvas.height;
            this.px = this.x;
            this.py = this.y;
            this.speed = (windVelocity * 0.08) + Math.random() * 0.2;
            this.life = Math.random() * 120 + 80;
        }

        update(airfoilX, airfoilY, chordLength, thicknessScale) {
            this.px = this.x;
            this.py = this.y;
            this.x += this.speed;

            const params = getProfileParams();
            const isStalled = angleOfAttack > params.stallAoA || angleOfAttack < -params.stallAoA;

            const dx = this.x - airfoilX;
            
            if (dx >= 0 && dx <= chordLength) {
                const ratio = dx / chordLength;
                const camberY = Math.sin(ratio * Math.PI) * thicknessScale * (angleOfAttack * 0.07 + params.camber);
                const thickness = Math.sqrt(ratio) * (1 - ratio) * thicknessScale * 1.8;

                if (this.y < airfoilY) {
                    // UPPER SURFACE FLOW
                    if (isStalled && ratio > 0.3) {
                        this.y += (airfoilY - thicknessScale - this.y) * 0.02 + (Math.random() - 0.45) * 4;
                    } else {
                        const targetDeflectionY = airfoilY - thickness - camberY - 8;
                        this.y += (targetDeflectionY - this.y) * (0.05 + ratio * 0.05);
                    }
                } else {
                    // LOWER SURFACE FLOW
                    const targetDeflectionY = airfoilY + thickness - camberY + 8;
                    this.y += (targetDeflectionY - this.y) * (0.05 + ratio * 0.05);
                }
            } else if (dx > chordLength && dx < chordLength + 100) {
                const ratio = (dx - chordLength) / 100;
                
                if (isStalled) {
                    this.y += Math.sin(this.x * 0.1) * 3 + (Math.random() - 0.5) * 4 * (1 - ratio);
                } else {
                    const targetWakeY = airfoilY - (angleOfAttack * 0.8);
                    this.y += (targetWakeY - this.y) * 0.05;
                }
            }

            if (this.x > tunnelCanvas.width) {
                this.reset(false);
            }
        }

        draw() {
            const params = getProfileParams();
            const isStalled = angleOfAttack > params.stallAoA || angleOfAttack < -params.stallAoA;
            
            if (isStalled && this.y < tunnelCanvas.height / 2 - 20) {
                tunnelCtx.strokeStyle = 'rgba(255, 101, 0, 0.25)'; // Red stall streams
            } else {
                tunnelCtx.strokeStyle = 'rgba(198, 0, 0, 0.16)'; // Blue streams
            }
            
            tunnelCtx.lineWidth = 1.2;
            tunnelCtx.beginPath();
            tunnelCtx.moveTo(this.px, this.py);
            tunnelCtx.lineTo(this.x, this.y);
            tunnelCtx.stroke();
        }
    }

    function initTunnelParticles() {
        streamParticles = [];
        for (let i = 0; i < particleCount; i++) {
            streamParticles.push(new FlowStreamline());
        }
    }

    // Mathematical Lift coefficient logic
    function calculateLiftCoefficient(aoa, params) {
        if (aoa > params.stallAoA) {
            return 0.35 - (aoa - params.stallAoA) * 0.015;
        } else if (aoa < -params.stallAoA) {
            return -0.35 - (aoa + params.stallAoA) * 0.015;
        } else {
            return params.zeroLiftCL + 0.11 * aoa;
        }
    }

    // Render the Lift Polar curve graph on the secondary canvas
    function renderPolarPlot(currentCL, params) {
        polarCtx.clearRect(0, 0, polarCanvas.width, polarCanvas.height);

        const margin = 40;
        const width = polarCanvas.width - 2 * margin;
        const height = polarCanvas.height - 2 * margin;

        const minAoA = -10, maxAoA = 25;
        const minCL = -1.0, maxCL = 2.0;

        function getXPixel(aoa) {
            return margin + ((aoa - minAoA) / (maxAoA - minAoA)) * width;
        }
        function getYPixel(cl) {
            return margin + (1 - (cl - minCL) / (maxCL - minCL)) * height;
        }

        // Draw plot background coordinates grid
        polarCtx.strokeStyle = 'rgba(198, 0, 0, 0.02)';
        polarCtx.lineWidth = 1;
        
        // Vertical grid lines
        for (let aoa = minAoA; aoa <= maxAoA; aoa += 5) {
            const x = getXPixel(aoa);
            polarCtx.beginPath();
            polarCtx.moveTo(x, margin);
            polarCtx.lineTo(x, polarCanvas.height - margin);
            polarCtx.stroke();
            
            // Labels
            polarCtx.fillStyle = 'rgba(45, 41, 39, 0.4)';
            polarCtx.font = '9px monospace';
            polarCtx.textAlign = 'center';
            polarCtx.fillText(`${aoa}°`, x, polarCanvas.height - margin + 15);
        }

        // Horizontal grid lines
        for (let cl = minCL; cl <= maxCL; cl += 0.5) {
            const y = getYPixel(cl);
            polarCtx.beginPath();
            polarCtx.moveTo(margin, y);
            polarCtx.lineTo(polarCanvas.width - margin, y);
            polarCtx.stroke();

            // Labels
            polarCtx.fillStyle = 'rgba(45, 41, 39, 0.4)';
            polarCtx.font = '9px monospace';
            polarCtx.textAlign = 'right';
            polarCtx.fillText(cl.toFixed(1), margin - 8, y + 3);
        }

        // Draw axes (heavy graphite pencil lines)
        polarCtx.strokeStyle = 'rgba(45, 41, 39, 0.2)';
        polarCtx.lineWidth = 1.5;
        
        // Zero AoA vertical axis
        const zeroX = getXPixel(0);
        polarCtx.beginPath();
        polarCtx.moveTo(zeroX, margin);
        polarCtx.lineTo(zeroX, polarCanvas.height - margin);
        polarCtx.stroke();

        // Zero CL horizontal axis
        const zeroY = getYPixel(0);
        polarCtx.beginPath();
        polarCtx.moveTo(margin, zeroY);
        polarCtx.lineTo(polarCanvas.width - margin, zeroY);
        polarCtx.stroke();

        // Draw the full performance curve line
        polarCtx.strokeStyle = '#c60000';
        polarCtx.lineWidth = 2;
        polarCtx.beginPath();
        for (let aoa = minAoA; aoa <= maxAoA; aoa += 0.5) {
            const cl = calculateLiftCoefficient(aoa, params);
            const x = getXPixel(aoa);
            const y = getYPixel(cl);
            if (aoa === minAoA) polarCtx.moveTo(x, y);
            else polarCtx.lineTo(x, y);
        }
        polarCtx.stroke();

        // Plot current operating point (Red dot + coordinates projection)
        const curX = getXPixel(angleOfAttack);
        const curY = getYPixel(currentCL);

        // Dashed grid project guides
        polarCtx.setLineDash([3, 3]);
        polarCtx.strokeStyle = '#ff6500';
        polarCtx.lineWidth = 1;

        // Line to vertical axis (CL)
        polarCtx.beginPath();
        polarCtx.moveTo(curX, curY);
        polarCtx.lineTo(margin, curY);
        polarCtx.stroke();

        // Line to horizontal axis (AoA)
        polarCtx.beginPath();
        polarCtx.moveTo(curX, curY);
        polarCtx.lineTo(curX, polarCanvas.height - margin);
        polarCtx.stroke();
        polarCtx.setLineDash([]); // Reset dash

        // Draw current operating point dot
        polarCtx.fillStyle = '#ff6500';
        polarCtx.beginPath();
        polarCtx.arc(curX, curY, 5, 0, Math.PI * 2);
        polarCtx.fill();

        // Label details near point
        polarCtx.fillStyle = '#2d2927';
        polarCtx.font = '10px monospace';
        polarCtx.textAlign = 'left';
        polarCtx.fillText(`[AoA: ${angleOfAttack}°, CL: ${currentCL.toFixed(2)}]`, curX + 8, curY - 5);
    }

    let lastPolarAoA = null;
    let lastPolarProfile = null;
    let lastHudAoA = null;
    let lastHudVel = null;
    let lastHudProfile = null;
    let isTunnelVisible = true;
    let tunnelRafId = null;

    const stallBadge = document.getElementById('stall-warning-badge');
    const hudLd = document.getElementById('hud-ld-ratio');
    const hudFlow = document.getElementById('hud-boundary-flow');
    const hudQ = document.getElementById('hud-dyn-q');
    const hudRe = document.getElementById('hud-reynolds');

    // Canvas Draw: Airfoil Profile and Streamlines
    function renderTunnelFrame() {
        tunnelRafId = null;
        if (!isTunnelVisible) return;

        tunnelCtx.clearRect(0, 0, tunnelCanvas.width, tunnelCanvas.height);
        
        const airfoilX = tunnelCanvas.width / 2 - 60;
        const airfoilY = tunnelCanvas.height / 2 + 10;
        const chordLength = 130;
        const thicknessScale = 15;

        // Perform calculation: Lift & Drag Coefficients
        const params = getProfileParams();
        const cL = calculateLiftCoefficient(angleOfAttack, params);
        let cD = params.cdZero + (cL * cL) / (Math.PI * 1.3);
        const isStalled = angleOfAttack > params.stallAoA || angleOfAttack < -params.stallAoA;
        if (isStalled) cD += 0.085;

        // Only mutate DOM HUD & Polar Plot when inputs actually change
        if (lastHudAoA !== angleOfAttack || lastHudVel !== windVelocity || lastHudProfile !== wingProfile) {
            lastHudAoA = angleOfAttack;
            lastHudVel = windVelocity;
            lastHudProfile = wingProfile;

            if (isStalled) {
                tunnelStatus.textContent = 'WARNING: AIRFLOW STALL';
                tunnelStatus.className = 'canvas-live-badge stall';
                if (stallBadge) stallBadge.style.display = 'inline-flex';
                valCL.className = 'readout-val warning';
                valCD.className = 'readout-val warning';
                if (hudFlow) {
                    hudFlow.textContent = 'TURBULENT SEPARATION';
                    hudFlow.style.color = 'var(--stall-red)';
                }
            } else {
                tunnelStatus.textContent = cL >= 0 ? 'LIFT GENERATED' : 'DOWNFORCE GENERATED';
                tunnelStatus.className = 'canvas-live-badge';
                if (stallBadge) stallBadge.style.display = 'none';
                valCL.className = 'readout-val';
                valCD.className = 'readout-val';
                if (hudFlow) {
                    hudFlow.textContent = 'LAMINAR FLOW';
                    hudFlow.style.color = 'var(--aero-cyan)';
                }
            }

            valCL.textContent = cL.toFixed(2);
            valCD.textContent = cD.toFixed(3);

            if (hudLd) {
                const ldRatio = cD > 0 ? (cL / cD).toFixed(1) : '0.0';
                hudLd.textContent = `${ldRatio} L/D`;
            }
            if (hudQ) {
                const dynQ = Math.round(0.5 * 1.225 * windVelocity * windVelocity);
                hudQ.textContent = `${dynQ} Pa`;
            }
            if (hudRe) {
                const reynoldsVal = ((1.225 * windVelocity * 0.13) / 1.81e-5 / 100000).toFixed(2);
                hudRe.innerHTML = `${reynoldsVal} &times; 10<sup>5</sup>`;
            }
        }

        // Draw background mesh grid lines inside tunnel visualizer
        tunnelCtx.strokeStyle = 'rgba(198, 0, 0, 0.015)';
        tunnelCtx.lineWidth = 1;
        const spacing = 20;
        tunnelCtx.beginPath();
        for (let x = 0; x < tunnelCanvas.width; x += spacing) {
            tunnelCtx.moveTo(x, 0); tunnelCtx.lineTo(x, tunnelCanvas.height);
        }
        for (let y = 0; y < tunnelCanvas.height; y += spacing) {
            tunnelCtx.moveTo(0, y); tunnelCtx.lineTo(tunnelCanvas.width, y);
        }
        tunnelCtx.stroke();

        // Update & Render flow streamlines
        streamParticles.forEach(p => {
            p.update(airfoilX, airfoilY, chordLength, thicknessScale);
            p.draw();
        });

        // Draw Airfoil Profile
        tunnelCtx.save();
        
        const pivotX = airfoilX + chordLength * 0.25;
        const pivotY = airfoilY;
        
        tunnelCtx.translate(pivotX, pivotY);
        const radAoA = angleOfAttack * Math.PI / 180;
        tunnelCtx.rotate(-radAoA);
        tunnelCtx.translate(-pivotX, -pivotY);

        // Render Airfoil Shape
        tunnelCtx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        tunnelCtx.strokeStyle = '#2d2927';
        tunnelCtx.lineWidth = 2.0;
        tunnelCtx.beginPath();
        
        const steps = 40;
        // Upper surface
        for (let i = 0; i <= steps; i++) {
            const ratio = i / steps;
            const x = airfoilX + ratio * chordLength;
            const thickness = Math.sqrt(ratio) * (1 - ratio) * thicknessScale * 1.8;
            const camberY = Math.sin(ratio * Math.PI) * thicknessScale * params.camber;
            
            const y = airfoilY - thickness - camberY;
            if (i === 0) tunnelCtx.moveTo(x, y);
            else tunnelCtx.lineTo(x, y);
        }
        // Lower surface
        for (let i = steps; i >= 0; i--) {
            const ratio = i / steps;
            const x = airfoilX + ratio * chordLength;
            const thickness = Math.sqrt(ratio) * (1 - ratio) * thicknessScale * 1.8;
            const camberY = Math.sin(ratio * Math.PI) * thicknessScale * params.camber;
            
            const y = airfoilY + thickness - camberY;
            tunnelCtx.lineTo(x, y);
        }
        
        tunnelCtx.closePath();
        tunnelCtx.fill();
        tunnelCtx.stroke();

        // Draw lift vector arrow
        if (Math.abs(cL) > 0.05) {
            tunnelCtx.strokeStyle = isStalled ? '#ff6500' : '#c60000';
            tunnelCtx.fillStyle = isStalled ? '#ff6500' : '#c60000';
            tunnelCtx.lineWidth = 2.0;

            const arrowLength = cL * 55;
            const arrowEndX = pivotX;
            const arrowEndY = pivotY - arrowLength;

            tunnelCtx.beginPath();
            tunnelCtx.moveTo(pivotX, pivotY);
            tunnelCtx.lineTo(arrowEndX, arrowEndY);
            tunnelCtx.stroke();

            const headSize = 6;
            const arrowDir = cL > 0 ? 1 : -1;
            tunnelCtx.beginPath();
            tunnelCtx.moveTo(arrowEndX, arrowEndY);
            tunnelCtx.lineTo(arrowEndX - headSize, arrowEndY + headSize * arrowDir);
            tunnelCtx.lineTo(arrowEndX + headSize, arrowEndY + headSize * arrowDir);
            tunnelCtx.closePath();
            tunnelCtx.fill();
        }

        tunnelCtx.restore();

        // Render secondary polar plot only when AoA or profile changes
        if (lastPolarAoA !== angleOfAttack || lastPolarProfile !== wingProfile) {
            lastPolarAoA = angleOfAttack;
            lastPolarProfile = wingProfile;
            renderPolarPlot(cL, params);
        }

        tunnelTime++;
        tunnelRafId = requestAnimationFrame(renderTunnelFrame);
    }

    // Reset controls
    if (btnTunnelReset) {
        btnTunnelReset.addEventListener('click', () => {
            sliderAoA.value = 4;
            sliderVelocity.value = 30;
            if (selectProfile) selectProfile.value = 'naca4412';
            wingProfile = 'naca4412';
            angleOfAttack = 4;
            windVelocity = 30;
            txtAoA.textContent = '+4.0°';
            txtVelocity.textContent = '30 m/s';
            lastPolarAoA = null;
            lastHudAoA = null;
            initTunnelParticles();
        });
    }

    // Snapshot download exporter
    if (btnTunnelSnapshot) {
        btnTunnelSnapshot.addEventListener('click', () => {
            tunnelCtx.font = '10px monospace';
            tunnelCtx.fillStyle = 'rgba(45, 41, 39, 0.3)';
            tunnelCtx.fillText(`CFD STAMP // Profile: ${wingProfile.toUpperCase()} // AoA: ${angleOfAttack}° // V: ${windVelocity}m/s`, 15, tunnelCanvas.height - 15);

            const imageURL = tunnelCanvas.toDataURL('image/png');
            const link = document.createElement('a');
            link.download = `dhruv_cfd_mesh_${wingProfile}_${Date.now()}.png`;
            link.href = imageURL;
            link.click();
        });
    }

    // Sizing adjustments
    function adjustTunnelCanvasSize() {
        if (!tunnelCanvas || !polarCanvas) return;
        
        const parentW = tunnelCanvas.parentElement.clientWidth;
        
        tunnelCanvas.width = parentW - 24;
        tunnelCanvas.height = 350;
        
        polarCanvas.width = polarCanvas.parentElement.clientWidth - 24;
        polarCanvas.height = 350;
        
        lastPolarAoA = null;
        initTunnelParticles();
    }

    // Pause Wind Tunnel 2D canvas loop when off-screen
    if (tunnelCanvas) {
        const tunnelObs = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                isTunnelVisible = entry.isIntersecting;
                if (isTunnelVisible && !tunnelRafId) {
                    tunnelRafId = requestAnimationFrame(renderTunnelFrame);
                }
            });
        }, { rootMargin: '150px' });
        tunnelObs.observe(tunnelCanvas);
    }

    // ----------------------------------------------------------------------
    // 9. Interactive 3D Word-Merging Simulator (Conceptual Orbit)
    // ----------------------------------------------------------------------
    const mergerCanvas = document.getElementById('word-merger-canvas');
    if (mergerCanvas) {
        const mergerCtx = mergerCanvas.getContext('2d');
        const sliderOrbitSpeed = document.getElementById('control-orbit-speed');
        const btnMergeAction = document.getElementById('btn-merge-action');
        const mergerStatus = document.getElementById('merger-status');
        const txtOrbitSpeed = document.getElementById('orbit-speed-val');

        let orbitSpeed = sliderOrbitSpeed ? parseFloat(sliderOrbitSpeed.value) : 1.0;
        let isMerging = false;
        let mergeAlpha = 0;
        let orbitWords = [];
        let isMergerVisible = false;
        let mergerRafId = null;
        let lastMergerState = null;
        
        const concepts = [
            "AERODYNAMICS", "ROCKETRY", "PROPULSION", "CAD", 
            "3D PRINTING", "CFD", "CALCULUS", "PHYSICS", 
            "SOLIDWORKS", "WIND TUNNEL", "ORBITS", "GLIDERS"
        ];

        if (sliderOrbitSpeed) {
            sliderOrbitSpeed.addEventListener('input', (e) => {
                orbitSpeed = parseFloat(e.target.value);
                if (txtOrbitSpeed) txtOrbitSpeed.textContent = `${orbitSpeed.toFixed(1)}x`;
            });
        }

        function initMergerOrbits() {
            orbitWords = [];
            concepts.forEach((txt, idx) => {
                const phi = Math.acos(-1 + (2 * idx) / concepts.length);
                const theta = Math.sqrt(concepts.length * Math.PI) * phi;
                
                orbitWords.push({
                    text: txt,
                    theta: theta,
                    phi: phi,
                    radius: 120 + Math.random() * 20,
                    cx: 0, cy: 0, cz: 0
                });
            });
        }

        function updateMergerFrame() {
            mergerRafId = null;
            if (!isMergerVisible) return;

            mergerCtx.clearRect(0, 0, mergerCanvas.width, mergerCanvas.height);
            const cx = mergerCanvas.width / 2;
            const cy = mergerCanvas.height / 2;

            mergerCtx.strokeStyle = 'rgba(198, 0, 0, 0.015)';
            mergerCtx.lineWidth = 1;
            mergerCtx.beginPath();
            for (let x = 0; x < mergerCanvas.width; x += 30) {
                mergerCtx.moveTo(x, 0); mergerCtx.lineTo(x, mergerCanvas.height);
            }
            for (let y = 0; y < mergerCanvas.height; y += 30) {
                mergerCtx.moveTo(0, y); mergerCtx.lineTo(mergerCanvas.width, y);
            }
            mergerCtx.stroke();

            if (isMerging) {
                mergeAlpha += (1 - mergeAlpha) * 0.08;
            } else {
                mergeAlpha += (0 - mergeAlpha) * 0.08;
            }

            if (lastMergerState !== isMerging && mergerStatus) {
                lastMergerState = isMerging;
                mergerStatus.textContent = isMerging ? 'CONFLUX MERGING ACTIVE' : 'ORBITING ACTIVE';
                mergerStatus.className = isMerging ? 'canvas-live-badge stall' : 'canvas-live-badge';
            }

            orbitWords.forEach(w => {
                if (!isMerging) {
                    w.theta += 0.006 * orbitSpeed;
                    w.phi += 0.003 * orbitSpeed;
                }

                const tx = Math.sin(w.phi) * Math.cos(w.theta) * w.radius;
                const ty = Math.sin(w.phi) * Math.sin(w.theta) * w.radius;
                const tz = Math.cos(w.phi) * w.radius;

                const targetX = isMerging ? 0 : tx;
                const targetY = isMerging ? 0 : ty;
                const targetZ = isMerging ? 0 : tz;

                w.cx += (targetX - w.cx) * 0.08;
                w.cy += (targetY - w.cy) * 0.08;
                w.cz += (targetZ - w.cz) * 0.08;

                const scale = 260 / (260 + w.cz);
                const screenX = cx + w.cx * scale;
                const screenY = cy - w.cy * scale;

                const distToCenter = Math.sqrt(w.cx * w.cx + w.cy * w.cy + w.cz * w.cz);
                if (distToCenter > 10) {
                    mergerCtx.strokeStyle = `rgba(198, 0, 0, ${0.05 * (1 - mergeAlpha) * scale})`;
                    mergerCtx.setLineDash([2, 2]);
                    mergerCtx.beginPath();
                    mergerCtx.moveTo(cx, cy);
                    mergerCtx.lineTo(screenX, screenY);
                    mergerCtx.stroke();
                    mergerCtx.setLineDash([]);
                }

                const alpha = (1 - mergeAlpha) * scale * (w.cz < 0 ? 1 : 0.45);
                if (alpha > 0.05) {
                    mergerCtx.fillStyle = w.cz < 0 ? `rgba(198, 0, 0, ${alpha})` : `rgba(45, 41, 39, ${alpha})`;
                    mergerCtx.font = `${Math.round(10 + scale * 4)}px Space Grotesk`;
                    mergerCtx.textAlign = 'center';
                    mergerCtx.fillText(w.text, screenX, screenY);
                }
            });

            if (mergeAlpha > 0.05) {
                mergerCtx.strokeStyle = `rgba(255, 101, 0, ${mergeAlpha * 0.25})`;
                mergerCtx.lineWidth = 1.5;
                mergerCtx.beginPath();
                mergerCtx.arc(cx, cy, 75 + Math.sin(Date.now() * 0.003) * 5, 0, Math.PI * 2);
                mergerCtx.stroke();

                mergerCtx.strokeStyle = `rgba(45, 41, 39, ${mergeAlpha * 0.15})`;
                mergerCtx.lineWidth = 1.0;
                mergerCtx.beginPath();
                mergerCtx.arc(cx, cy, 70, 0, Math.PI * 2);
                mergerCtx.stroke();

                mergerCtx.fillStyle = `rgba(198, 0, 0, ${mergeAlpha})`;
                mergerCtx.font = 'bold 20px Space Grotesk';
                mergerCtx.textAlign = 'center';
                mergerCtx.fillText("DHRUV GUPTA", cx, cy - 8);

                mergerCtx.fillStyle = `rgba(255, 101, 0, ${mergeAlpha})`;
                mergerCtx.font = '10px Fira Code';
                mergerCtx.fillText("AEROSPACE STUDENT", cx, cy + 14);

                mergerCtx.fillStyle = `rgba(113, 128, 150, ${mergeAlpha * 0.8})`;
                mergerCtx.font = '9px Space Grotesk';
                mergerCtx.fillText("STARTING DSU NEXT WEEK // DW-001", cx, cy + 28);
            }

            mergerRafId = requestAnimationFrame(updateMergerFrame);
        }

        if (btnMergeAction) {
            btnMergeAction.addEventListener('click', () => {
                isMerging = !isMerging;
                btnMergeAction.innerHTML = isMerging 
                    ? `<i class="fa-solid fa-expand"></i> Disperse Orbit` 
                    : `<i class="fa-solid fa-compress"></i> Trigger Merge`;
            });
        }

        mergerCanvas.addEventListener('mouseenter', () => {
            isMerging = true;
            if (btnMergeAction) {
                btnMergeAction.innerHTML = `<i class="fa-solid fa-expand"></i> Disperse Orbit`;
            }
        });

        mergerCanvas.addEventListener('mouseleave', () => {
            isMerging = false;
            if (btnMergeAction) {
                btnMergeAction.innerHTML = `<i class="fa-solid fa-compress"></i> Trigger Merge`;
            }
        });

        function adjustMergerCanvasSize() {
            mergerCanvas.width = mergerCanvas.parentElement.clientWidth - 24;
            mergerCanvas.height = 350;
            initMergerOrbits();
        }

        adjustMergerCanvasSize();
        initMergerOrbits();

        const mergerObs = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                isMergerVisible = entry.isIntersecting;
                if (isMergerVisible && !mergerRafId) {
                    mergerRafId = requestAnimationFrame(updateMergerFrame);
                }
            });
        }, { rootMargin: '150px' });
        mergerObs.observe(mergerCanvas);

        window.addEventListener('resize', adjustMergerCanvasSize);
    }

    // ----------------------------------------------------------------------
    // 11. Interactive CAD Sketchpad (Event-Driven Rendering — 0% CPU When Idle)
    // ----------------------------------------------------------------------
    const sketchpadCanvas = document.getElementById('cad-sketchpad-canvas');
    if (sketchpadCanvas) {
        const sketchCtx = sketchpadCanvas.getContext('2d');
        const selectTool = document.getElementById('control-sketchpad-tool');
        const btnClear = document.getElementById('btn-sketchpad-clear');
        const sketchpadStatus = document.getElementById('sketchpad-status');

        let shapes = [];
        let isDrawing = false;
        let startX = 0, startY = 0;
        let curMouseX = 0, curMouseY = 0;
        let hoverX = 0, hoverY = 0;
        let isMouseOverCanvas = false;
        let activeTool = selectTool ? selectTool.value : 'line';
        let isShiftPressed = false;
        let sketchRafPending = false;

        function scheduleSketchpadDraw() {
            if (!sketchRafPending) {
                sketchRafPending = true;
                requestAnimationFrame(() => {
                    sketchRafPending = false;
                    drawSketchpadFrame();
                });
            }
        }

        window.addEventListener('keydown', (e) => {
            if (e.key === 'Shift') {
                isShiftPressed = true;
                if (isDrawing) scheduleSketchpadDraw();
            }
        });

        window.addEventListener('keyup', (e) => {
            if (e.key === 'Shift') {
                isShiftPressed = false;
                if (isDrawing) scheduleSketchpadDraw();
            }
        });

        if (selectTool) {
            selectTool.addEventListener('change', (e) => {
                activeTool = e.target.value;
            });
        }

        sketchpadCanvas.addEventListener('mouseenter', () => {
            isMouseOverCanvas = true;
            scheduleSketchpadDraw();
        });

        sketchpadCanvas.addEventListener('mouseleave', () => {
            isMouseOverCanvas = false;
            isDrawing = false;
            if (sketchpadStatus) {
                sketchpadStatus.textContent = 'READY FOR CAD';
                sketchpadStatus.className = 'canvas-live-badge';
            }
            scheduleSketchpadDraw();
        });

        function getMousePos(e) {
            const rect = sketchpadCanvas.getBoundingClientRect();
            const scaleX = sketchpadCanvas.width / rect.width;
            const scaleY = sketchpadCanvas.height / rect.height;
            return {
                x: (e.clientX - rect.left) * scaleX,
                y: (e.clientY - rect.top) * scaleY
            };
        }

        sketchpadCanvas.addEventListener('mousedown', (e) => {
            const pos = getMousePos(e);
            startX = pos.x;
            startY = pos.y;
            curMouseX = pos.x;
            curMouseY = pos.y;
            isDrawing = true;
            if (sketchpadStatus) {
                sketchpadStatus.textContent = 'DRAFTING GEOMETRY';
                sketchpadStatus.className = 'canvas-live-badge stall';
            }
            scheduleSketchpadDraw();
        });

        sketchpadCanvas.addEventListener('mousemove', (e) => {
            const pos = getMousePos(e);
            hoverX = pos.x;
            hoverY = pos.y;
            if (isDrawing) {
                curMouseX = pos.x;
                curMouseY = pos.y;
            }
            scheduleSketchpadDraw();
        });

        sketchpadCanvas.addEventListener('mouseup', (e) => {
            if (!isDrawing) return;
            const pos = getMousePos(e);
            curMouseX = pos.x;
            curMouseY = pos.y;

            let finalX2 = curMouseX;
            let finalY2 = curMouseY;

            if (activeTool === 'line' && isShiftPressed) {
                const dx = curMouseX - startX;
                const dy = curMouseY - startY;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const theta = Math.atan2(dy, dx);
                const snapAngle = Math.round(theta / (Math.PI / 12)) * (Math.PI / 12);
                finalX2 = startX + Math.cos(snapAngle) * dist;
                finalY2 = startY + Math.sin(snapAngle) * dist;
            }

            shapes.push({
                type: activeTool,
                x1: startX, y1: startY,
                x2: finalX2, y2: finalY2
            });

            isDrawing = false;
            if (sketchpadStatus) {
                sketchpadStatus.textContent = 'DRAFT COMPLETED';
                sketchpadStatus.className = 'canvas-live-badge';
            }
            scheduleSketchpadDraw();
        });

        if (btnClear) {
            btnClear.addEventListener('click', () => {
                shapes = [];
                if (sketchpadStatus) {
                    sketchpadStatus.textContent = 'SHEET CLEARED';
                }
                scheduleSketchpadDraw();
            });
        }

        function drawAirframeTemplate(cx, cy) {
            sketchCtx.strokeStyle = 'rgba(198, 0, 0, 0.08)';
            sketchCtx.lineWidth = 1.2;

            sketchCtx.setLineDash([4, 4]);
            sketchCtx.beginPath();
            sketchCtx.moveTo(cx - 200, cy);
            sketchCtx.lineTo(cx + 200, cy);
            sketchCtx.stroke();
            sketchCtx.setLineDash([]);

            sketchCtx.beginPath();
            sketchCtx.moveTo(cx + 170, cy);
            sketchCtx.quadraticCurveTo(cx + 100, cy - 15, cx + 50, cy - 15);
            sketchCtx.lineTo(cx - 150, cy - 15);
            sketchCtx.lineTo(cx - 160, cy - 40);
            sketchCtx.lineTo(cx - 175, cy - 40);
            sketchCtx.lineTo(cx - 165, cy);
            
            sketchCtx.lineTo(cx - 175, cy + 40);
            sketchCtx.lineTo(cx - 160, cy + 40);
            sketchCtx.lineTo(cx - 150, cy + 15);
            sketchCtx.lineTo(cx + 50, cy + 15);
            sketchCtx.quadraticCurveTo(cx + 100, cy + 15, cx + 170, cy);
            sketchCtx.stroke();

            sketchCtx.beginPath();
            sketchCtx.moveTo(cx + 20, cy - 15);
            sketchCtx.lineTo(cx - 100, cy - 160);
            sketchCtx.lineTo(cx - 120, cy - 160);
            sketchCtx.lineTo(cx - 80, cy - 15);
            sketchCtx.stroke();

            sketchCtx.beginPath();
            sketchCtx.moveTo(cx + 20, cy + 15);
            sketchCtx.lineTo(cx - 100, cy + 160);
            sketchCtx.lineTo(cx - 120, cy + 160);
            sketchCtx.lineTo(cx - 80, cy + 15);
            sketchCtx.stroke();
        }

        function drawSketchpadFrame() {
            sketchCtx.clearRect(0, 0, sketchpadCanvas.width, sketchpadCanvas.height);
            const cx = sketchpadCanvas.width / 2;
            const cy = sketchpadCanvas.height / 2;

            sketchCtx.strokeStyle = 'rgba(198, 0, 0, 0.02)';
            sketchCtx.lineWidth = 1;
            const step = 20;
            sketchCtx.beginPath();
            for (let x = 0; x < sketchpadCanvas.width; x += step) {
                sketchCtx.moveTo(x, 0); sketchCtx.lineTo(x, sketchpadCanvas.height);
            }
            for (let y = 0; y < sketchpadCanvas.height; y += step) {
                sketchCtx.moveTo(0, y); sketchCtx.lineTo(sketchpadCanvas.width, y);
            }
            sketchCtx.stroke();

            // Draw CAD cursor crosshairs overlay if hovering and not dragging
            if (isMouseOverCanvas && !isDrawing) {
                sketchCtx.strokeStyle = 'rgba(198, 0, 0, 0.12)';
                sketchCtx.lineWidth = 0.8;
                sketchCtx.setLineDash([3, 4]);
                sketchCtx.beginPath();
                sketchCtx.moveTo(0, hoverY); sketchCtx.lineTo(sketchpadCanvas.width, hoverY);
                sketchCtx.moveTo(hoverX, 0); sketchCtx.lineTo(hoverX, sketchpadCanvas.height);
                sketchCtx.stroke();
                sketchCtx.setLineDash([]);

                sketchCtx.fillStyle = 'rgba(198, 0, 0, 0.65)';
                sketchCtx.font = '8px Fira Code';
                sketchCtx.fillText(`X:${Math.round(hoverX)} Y:${Math.round(hoverY)}`, hoverX + 8, hoverY - 6);
            }

            drawAirframeTemplate(cx, cy);

            sketchCtx.strokeStyle = '#2d2927';
            sketchCtx.lineWidth = 1.8;
            sketchCtx.fillStyle = 'rgba(45, 41, 39, 0.7)';
            sketchCtx.font = '9px Fira Code';

            shapes.forEach(s => {
                if (s.type === 'line') {
                    sketchCtx.beginPath();
                    sketchCtx.moveTo(s.x1, s.y1);
                    sketchCtx.lineTo(s.x2, s.y2);
                    sketchCtx.stroke();

                    sketchCtx.fillStyle = '#2d2927';
                    sketchCtx.beginPath(); sketchCtx.arc(s.x1, s.y1, 2.5, 0, Math.PI*2); sketchCtx.fill();
                    sketchCtx.beginPath(); sketchCtx.arc(s.x2, s.y2, 2.5, 0, Math.PI*2); sketchCtx.fill();

                    const dx = s.x2 - s.x1;
                    const dy = s.y2 - s.y1;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    
                    sketchCtx.fillText(`${dist.toFixed(0)}mm`, (s.x1 + s.x2)/2 + 5, (s.y1 + s.y2)/2 - 5);
                } else if (s.type === 'circle') {
                    const dx = s.x2 - s.x1;
                    const dy = s.y2 - s.y1;
                    const r = Math.sqrt(dx * dx + dy * dy);

                    sketchCtx.beginPath();
                    sketchCtx.arc(s.x1, s.y1, r, 0, Math.PI*2);
                    sketchCtx.stroke();

                    sketchCtx.fillStyle = '#2d2927';
                    sketchCtx.beginPath(); sketchCtx.arc(s.x1, s.y1, 2, 0, Math.PI*2); sketchCtx.fill();

                    sketchCtx.strokeStyle = 'rgba(45, 41, 39, 0.3)';
                    sketchCtx.lineWidth = 0.8;
                    sketchCtx.beginPath();
                    sketchCtx.moveTo(s.x1 - 10, s.y1); sketchCtx.lineTo(s.x1 + 10, s.y1);
                    sketchCtx.moveTo(s.x1, s.y1 - 10); sketchCtx.lineTo(s.x1, s.y1 + 10);
                    sketchCtx.stroke();

                    sketchCtx.fillStyle = 'rgba(45, 41, 39, 0.8)';
                    sketchCtx.fillText(`R: ${r.toFixed(0)}mm`, s.x1 + 5, s.y1 - 5);
                }
            });

            if (isDrawing) {
                let finalX2 = curMouseX;
                let finalY2 = curMouseY;

                sketchCtx.strokeStyle = '#c60000';
                sketchCtx.fillStyle = '#c60000';
                sketchCtx.lineWidth = 1.5;

                if (activeTool === 'line') {
                    const dx = curMouseX - startX;
                    const dy = curMouseY - startY;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    let theta = Math.atan2(dy, dx);

                    if (isShiftPressed) {
                        const snapAngle = Math.round(theta / (Math.PI / 12)) * (Math.PI / 12);
                        finalX2 = startX + Math.cos(snapAngle) * dist;
                        finalY2 = startY + Math.sin(snapAngle) * dist;
                        theta = snapAngle;
                    }

                    sketchCtx.setLineDash([3, 3]);
                    sketchCtx.strokeStyle = 'rgba(198, 0, 0, 0.3)';
                    sketchCtx.beginPath();
                    sketchCtx.moveTo(startX, startY); sketchCtx.lineTo(finalX2, startY);
                    sketchCtx.moveTo(finalX2, startY); sketchCtx.lineTo(finalX2, finalY2);
                    sketchCtx.stroke();
                    sketchCtx.setLineDash([]);

                    sketchCtx.strokeStyle = '#c60000';
                    sketchCtx.beginPath();
                    sketchCtx.moveTo(startX, startY);
                    sketchCtx.lineTo(finalX2, finalY2);
                    sketchCtx.stroke();

                    const deg = (theta * 180 / Math.PI).toFixed(0);
                    sketchCtx.font = '10px Fira Code';
                    sketchCtx.fillText(`L: ${dist.toFixed(0)}mm / θ: ${deg}°`, finalX2 + 10, finalY2 + 5);
                } else if (activeTool === 'circle') {
                    const dx = curMouseX - startX;
                    const dy = curMouseY - startY;
                    const r = Math.sqrt(dx * dx + dy * dy);

                    sketchCtx.beginPath();
                    sketchCtx.arc(startX, startY, r, 0, Math.PI*2);
                    sketchCtx.stroke();

                    sketchCtx.beginPath();
                    sketchCtx.moveTo(startX, startY);
                    sketchCtx.lineTo(curMouseX, curMouseY);
                    sketchCtx.stroke();

                    sketchCtx.font = '10px Fira Code';
                    sketchCtx.fillText(`R: ${r.toFixed(0)}mm`, curMouseX + 10, curMouseY - 5);
                }
            }
        }

        function adjustSketchpadCanvasSize() {
            sketchpadCanvas.width = sketchpadCanvas.parentElement.clientWidth - 24;
            sketchpadCanvas.height = 380;
            scheduleSketchpadDraw();
        }

        adjustSketchpadCanvasSize();
        window.addEventListener('resize', adjustSketchpadCanvasSize);
    }

    window.addEventListener('resize', () => {
        adjustTunnelCanvasSize();
    });

    adjustTunnelCanvasSize();
    renderTunnelFrame();

    // ======================================================================
});
