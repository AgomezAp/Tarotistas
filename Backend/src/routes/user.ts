import { Router } from "express";
import {
  loginUsuario,
  crearUsuario,
  verificarToken,
  obtenerPerfil,
} from "../controllers/user";

const router = Router();

/**
 * @route   POST /api/usuarios/login
 * @desc    Autenticar usuario
 * @access  Public
 */
router.post("/login", loginUsuario);

/**
 * @route   POST /api/usuarios/crear
 * @desc    Crear nuevo usuario (solo para configuración inicial)
 * @access  Public (puedes cambiar esto después)
 */
router.post("/crear", crearUsuario);

/**
 * @route   GET /api/usuarios/perfil
 * @desc    Obtener perfil del usuario autenticado
 * @access  Private
 */
router.get("/perfil", verificarToken, obtenerPerfil);

export default router;