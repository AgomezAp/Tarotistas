import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import Usuario from "../models/user";

// Clave secreta para JWT (deberías ponerla en variables de entorno)
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error("JWT_SECRET no está definido en las variables de entorno");
}

/**
 * Login de usuario
 */
export const loginUsuario = async (req: Request, res: Response) => {
  console.log("📥 Datos recibidos en el backend:", req.body);

  const { correo, contrasena } = req.body;

  try {
    // ✅ AGREGAR VALIDACIÓN DETALLADA
    if (!correo) {
      console.log("❌ Falta el correo");
      return res.status(400).json({ message: "El correo es obligatorio" });
    }

    if (!contrasena) {
      console.log("❌ Falta la contraseña");
      return res.status(400).json({ message: "La contraseña es obligatoria" });
    }

    console.log("🔍 Buscando usuario con correo:", correo);

    // Buscar usuario por correo
    const usuario = await Usuario.findOne({
      where: { correo: correo.toLowerCase() },
    });

    if (!usuario) {
      console.log("❌ Usuario no encontrado");
      return res.status(401).json({ message: "Credenciales incorrectas" });
    }

    console.log("✅ Usuario encontrado:", {
      id: usuario.id,
      correo: usuario.correo,
    });

    // Verificar contraseña
    const contraseñaValida = await usuario.verificarContraseña(contrasena);
    console.log("🔐 Resultado verificación contraseña:", contraseñaValida);

    if (!contraseñaValida) {
      console.log("❌ Contraseña incorrecta");
      return res.status(401).json({ message: "Credenciales incorrectas" });
    }

    // Generar JWT
    const token = jwt.sign(
      {
        id: usuario.id,
        correo: usuario.correo,
      },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    console.log("✅ Login exitoso, token generado");

    // 🔥 CAMBIO AQUÍ: Agregar 'success: true' para coincidir con el frontend
    res.json({
      success: true, // ← AGREGAR ESTA LÍNEA
      message: "Login exitoso",
      token,
      user: {
        // ← CAMBIAR 'usuario' por 'user' para coincidir con el frontend
        id: usuario.id,
        email: usuario.correo, // ← CAMBIAR 'correo' por 'email'
        role: "user", // Agregar role por defecto
      },
    });
  } catch (error) {
    console.error("❌ Error en login:", error);
    res.status(500).json({
      success: false, // ← AGREGAR
      message: "Error interno del servidor",
    });
  }
};

/**
 * Crear usuario (solo para desarrollo/configuración inicial)
 */
export const crearUsuario = async (req: Request, res: Response) => {
  const { correo, contrasena } = req.body;

  try {
    // Validar que lleguen los datos
    if (!correo || !contrasena) {
      return res.status(400).json({
        message: "Correo y contrasena son obligatorios",
      });
    }

    // Verificar si ya existe un usuario con ese correo
    const usuarioExistente = await Usuario.findOne({
      where: { correo: correo.toLowerCase() },
    });

    if (usuarioExistente) {
      return res.status(400).json({
        message: "Ya existe un usuario con ese correo",
      });
    }

    // Crear nuevo usuario (la contrasena se encripta automáticamente)
    const nuevoUsuario = await Usuario.create({
      correo: correo.toLowerCase(),
      contrasena,
    });

    res.status(201).json({
      message: "Usuario creado exitosamente",
      usuario: {
        id: nuevoUsuario.id,
        correo: nuevoUsuario.correo,
      },
    });
  } catch (error) {
    console.error("Error al crear usuario:", error);
    res.status(500).json({ message: "Error al crear usuario" });
  }
};

/**
 * Verificar token (middleware para rutas protegidas)
 */
export const verificarToken = async (
  req: Request,
  res: Response,
  next: any
) => {
  try {
    const token = req.header("Authorization")?.replace("Bearer ", "");

    if (!token) {
      return res.status(401).json({ message: "Token no proporcionado" });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as any;

    // Buscar usuario para asegurar que aún existe
    const usuario = await Usuario.findByPk(decoded.id);

    if (!usuario) {
      return res.status(401).json({ message: "Usuario no encontrado" });
    }

    // Agregar usuario a la request para uso posterior
    (req as any).usuario = {
      id: usuario.id,
      correo: usuario.correo,
    };

    next();
  } catch (error) {
    console.error("Error verificando token:", error);
    res.status(401).json({ message: "Token inválido" });
  }
};

/**
 * Obtener perfil del usuario autenticado
 */
export const obtenerPerfil = async (req: Request, res: Response) => {
  try {
    const usuario = (req as any).usuario;
    res.json({
      message: "Perfil obtenido exitosamente",
      usuario,
    });
  } catch (error) {
    console.error("Error obteniendo perfil:", error);
    res.status(500).json({ message: "Error interno del servidor" });
  }
};
