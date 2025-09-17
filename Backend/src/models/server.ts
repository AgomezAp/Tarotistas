import * as path from "path";
import dotenv from "dotenv";
import cors from "cors";
import express, { Application } from "express";
import { rateLimiter } from "../controllers/rateLimiter";
import RPagos from "../routes/pagos.js";
import Rtarotista from "../routes/tarotistas.js";
import { Tarotista } from "./tarotista.js";
import RusuarioRoutes from "../routes/user.js";
import Rmensajeria from "../routes/mensajeria.js";
import Usuario from "./user";
dotenv.config();

class Server {
  private app: Application;
  private port: string | undefined;

  constructor() {
    this.app = express();
    this.port = process.env.PORT || "3010";

    this.middlewares();
    this.routes(); // ✅ Registra rutas ANTES que el servidor se levante
    this.listen();
  }

  async listen() {
    await this.dbConnection();
    this.app.listen(this.port, () => {
      console.log("✅ Server running on port: " + this.port);
    });
  }

  routes() {
    console.log("📌 Registrando rutas...");
    this.app.use("/uploads/tarotistas", express.static(path.join(__dirname, "uploads/tarotistas")));
    this.app.use("/api/pagos", RPagos);
    this.app.use("/api/tarotistas", Rtarotista);
    this.app.use("/api/mensajeria", Rmensajeria);
    this.app.use("/api/usuarios", RusuarioRoutes);
    this.app.get("/test", (req, res) => {
      res.json({ msg: "Funciona test!" });
    });

    // Health check endpoint
    this.app.get("/health", (req, res) => {
      res.json({
        status: "OK",
        timestamp: new Date().toISOString(),
        service: "Tarotistas API",
      });
    });

    // Error handling middleware
    this.app.use(
      (
        err: any,
        req: express.Request,
        res: express.Response,
        next: express.NextFunction
      ) => {
        console.error("Error:", err);
        res.status(500).json({
          success: false,
          error: "Error interno del servidor",
          code: "INTERNAL_ERROR",
        });
      }
    );

    // 404 handler
    this.app.use((req, res) => {
      res.status(404).json({
        success: false,
        error: "Endpoint no encontrado",
        code: "NOT_FOUND",
      });
    });
  }

  middlewares() {
    this.app.use(
      "/uploads",
      express.static(path.join(__dirname, "../../uploads"))
    );
    this.app.use(express.json());
    this.app.use(rateLimiter);
    this.app.use(
      cors({
        origin: "*",
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
        allowedHeaders: ["Content-Type", "Authorization"],
      })
    );
  }

  async dbConnection() {
    try {
      await Tarotista.sync({ alter: true });
      await Usuario.sync({ alter: true });
      console.log("✅ Conexión a base de datos establecida correctamente");
    } catch (error) {
      console.error("❌ Error de conexión a la base de datos:", error);
    }
  }
}

export default Server;
