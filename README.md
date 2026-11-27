# DHRUV.AERO // Aerospace Engineering Portfolio

> **Dhruv Gupta** — B.Tech Aerospace Engineering (1st Year) @ Dayananda Sagar University (DSU), Bengaluru  
> Interactive physics simulations, propulsion & orbital mechanics engines, and engineering visualizers.

[![Live Portfolio](https://img.shields.io/badge/Live_Portfolio-dhrgupta096.github.io%2Fportfolio-c60000?style=for-the-badge&logo=google-chrome&logoColor=white)](https://dhrgupta096.github.io/portfolio/)
[![GitHub](https://img.shields.io/badge/GitHub-dhrgupta096-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/dhrgupta096)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Dhruv_Gupta-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/dhruv-gupta-3b6589429)

---

## Selected Work

1. **VYOM — Space Debris Radar** (*2nd Prize Winner, ISRO Bharatiya Antariksh Hackathon*)  
   3D space-debris tracking dashboard across LEO–GEO with ISS/Tiangong keep-out volume shields and SGP4 conjunction analysis.  
   [GitHub](https://github.com/Dhrgupta096/vyom-orbital-safety-simulator) · [Live Demo](https://dhrgupta096.github.io/vyom-orbital-safety-simulator/)
2. **Mars Atlas** (*Regional 2nd Winner, 2026 NASA Space Apps Challenge*)  
   Interactive 3D Martian terrain & EVA survival console built on NASA MOLA elevation, THEMIS 100m IR, and A* traverse routing.  
   [GitHub](https://github.com/Dhrgupta096/mars-atlas) · [Live Demo](https://dhrgupta096.github.io/mars-atlas/)
3. **MCVN-1 — Magneto-Fluidic Virtual-Wall Rocket Nozzle**  
   Altitude-adaptive rocket nozzle concept combining tangential Coandă film cooling, micro-riblet lining, and an MHD Lorentz virtual skirt.
4. **Formula Drive — 3D F1 Playground**  
   Interactive 3D WebGL Formula 1 model kit, livery/compound customizer, and Rapier WASM driving physics simulator.  
   [GitHub](https://github.com/Dhrgupta096/Formula-drive) · [Live Simulator](https://dhrgupta096.github.io/Formula-drive/)

---

## Interactive Physics Labs (Built into the Portfolio)

- **01 Wind Tunnel**: Real-time streamlines, stall warning, and $C_L$ vs. $\alpha$ polar plot across NACA 4412, 2412, and 0012 airfoils.
- **02 Rocket Nozzle**: Quasi-1D isentropic de Laval nozzle solver ($\gamma = 1.2$, $p_0 = 7\text{ MPa}$) with Mach colormap, plume expansion, and shock diamonds.
- **03 3D Orbit**: Interactive 3D particle orbital depth simulation.
- **04 CAD Sketchpad**: Vector drafting sheet with live Euclidean length, radius, and $15^\circ$ angle-snap dimensioning.

---

## Run Locally

```bash
git clone https://github.com/Dhrgupta096/portfolio.git
cd portfolio
python3 -m http.server 5174
# Open http://localhost:5174
```

Run the nozzle physics sanity checks:
```bash
node nozzle.check.js
```

---

## Contact

- **Author**: Dhruv Gupta
- **Email**: [dhr.gupta096@gmail.com](mailto:dhr.gupta096@gmail.com)
- **GitHub**: [@Dhrgupta096](https://github.com/Dhrgupta096)
- **LinkedIn**: [dhruv-gupta-3b6589429](https://www.linkedin.com/in/dhruv-gupta-3b6589429)
