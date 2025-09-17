import { Router } from "express";
import {
  getTarotistas,
  getTarotistaById,
  createTarotista,
  updateTarotista,
  deleteTarotista,
  changeEstado,
  rateTarotista,
  actualizarFotoTarotista,
  eliminarFotoTarotista,
  obtenerFotoTarotista,
  incrementarConsultasTarotista,
} from "../controllers/tarotista";

import { verificarToken } from "../controllers/user";
import { uploadTarotistaFoto } from "../middleware/upload";

const router = Router();
router.post("/crear", verificarToken, createTarotista);
router.put("/actualizar/:id", verificarToken, updateTarotista);
// Rutas públicas
router.get("/obtener", getTarotistas);
router.get("/:id", getTarotistaById);

// Rutas protegidas
router.post(
  "/:id/foto",
  uploadTarotistaFoto.single("foto"),
  actualizarFotoTarotista
);
router.delete("/:id/foto", verificarToken, eliminarFotoTarotista);
router.get("/:id/foto", obtenerFotoTarotista);

router.delete("/:id", verificarToken, deleteTarotista);
router.patch("/:id/estado", verificarToken, changeEstado);
router.post("/:id/calificar", verificarToken, rateTarotista);
router.patch(
  "/incrementar-consultas/:id",
  verificarToken,
  incrementarConsultasTarotista
);
export default router;
