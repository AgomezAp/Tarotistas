import { Request, Response } from "express";
import Tarotista from "../models/tarotista";
import path from "path";
import fs from "fs";
import sequelize from "../database/connection";
import { QueryTypes } from "sequelize";
/**
 * Obtener todos los tarotistas
 */
export const getTarotistas = async (req: Request, res: Response) => {
  try {
    const tarotistas = await Tarotista.findAll();
    res.json(tarotistas);
  } catch (error) {
    console.error("Error al obtener tarotistas:", error);
    res.status(500).json({ message: "Error al obtener tarotistas" });
  }
};

/**
 * Obtener un tarotista por ID
 */
export const getTarotistaById = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const tarotista = await Tarotista.findByPk(id);
    if (!tarotista) {
      return res.status(404).json({ message: "Tarotista no encontrado" });
    }
    res.json(tarotista);
  } catch (error) {
    console.error("Error al obtener tarotista:", error);
    res.status(500).json({ message: "Error al obtener tarotista" });
  }
};

/**
 * Crear un nuevo tarotista
 */
export const createTarotista = async (req: Request, res: Response) => {
  try {
    const nuevo = await Tarotista.create(req.body);
    res.status(201).json(nuevo);
  } catch (error) {
    console.error("Error al crear tarotista:", error);
    res.status(500).json({ message: "Error al crear tarotista" });
  }
};

/**
 * Actualizar un tarotista
 */
export const updateTarotista = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const tarotista = await Tarotista.findByPk(id);
    if (!tarotista) {
      return res.status(404).json({ message: "Tarotista no encontrado" });
    }

    await tarotista.update(req.body);
    res.json(tarotista);
  } catch (error) {
    console.error("Error al actualizar tarotista:", error);
    res.status(500).json({ message: "Error al actualizar tarotista" });
  }
};

/**
 * Eliminar un tarotista
 */
export const deleteTarotista = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const tarotista = await Tarotista.findByPk(id);
    if (!tarotista) {
      return res.status(404).json({ message: "Tarotista no encontrado" });
    }

    await tarotista.destroy();
    res.json({ message: "Tarotista eliminado correctamente" });
  } catch (error) {
    console.error("Error al eliminar tarotista:", error);
    res.status(500).json({ message: "Error al eliminar tarotista" });
  }
};

/**
 * Cambiar estado (online/offline)
 */
export const changeEstado = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { estado } = req.body; // "online" o "offline"

  try {
    const tarotista = await Tarotista.findByPk(id);
    if (!tarotista) {
      return res.status(404).json({ message: "Tarotista no encontrado" });
    }

    await tarotista.update({ estado });
    res.json({ message: `Estado cambiado a ${estado}`, tarotista });
  } catch (error) {
    console.error("Error al cambiar estado:", error);
    res.status(500).json({ message: "Error al cambiar estado" });
  }
};

/**
 * Calificar un tarotista
 */
export const rateTarotista = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { calificacion } = req.body; // number (ej: 1-5)

  try {
    const tarotista = await Tarotista.findByPk(id);
    if (!tarotista) {
      return res.status(404).json({ message: "Tarotista no encontrado" });
    }

    // actualizamos cantidad_calificaciones y recalculamos promedio
    const nuevaCantidad = tarotista.cantidad_calificaciones + 1;
    const nuevaCalificacion =
      (tarotista.calificacion * tarotista.cantidad_calificaciones +
        calificacion) /
      nuevaCantidad;

    await tarotista.update({
      cantidad_calificaciones: nuevaCantidad,
      calificacion: nuevaCalificacion,
    });

    res.json({ message: "Calificación registrada", tarotista });
  } catch (error) {
    console.error("Error al calificar tarotista:", error);
    res.status(500).json({ message: "Error al calificar tarotista" });
  }
};
export const actualizarFotoTarotista = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const { id } = req.params;

    // Verificar que el tarotista existe
    const tarotista = await Tarotista.findByPk(id);
    if (!tarotista) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(404).json({ message: "Tarotista no encontrado" });
    }

    // Verificar que se ha subido un archivo
    if (!req.file) {
      return res
        .status(400)
        .json({ message: "No se ha subido ningún archivo" });
    }

    // Si ya tenía una foto, eliminarla
    if (tarotista.foto_perfil) {
      const rutaAnterior = path.join(
        __dirname,
        `../uploads/tarotistas/${path.basename(tarotista.foto_perfil)}`
      );
      if (fs.existsSync(rutaAnterior)) {
        fs.unlinkSync(rutaAnterior);
      }
    }

    // Guardar la ruta de la nueva imagen
    const rutaRelativa = `/uploads/tarotistas/${req.file.filename}`;

    await tarotista.update({
      foto_perfil: rutaRelativa,
    });

    return res.status(200).json({
      message: "Foto del tarotista actualizada correctamente",
      data: {
        id: tarotista.id,
        nombre: tarotista.nombre,
        foto_perfil: rutaRelativa,
      },
    });
  } catch (error: any) {
    console.error("Error actualizando foto del tarotista:", error);
    if (req.file) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (e) {
        /* No hacer nada */
      }
    }
    return res.status(500).json({
      message: "Error actualizando la foto del tarotista",
      error: error.message,
    });
  }
};

/**
 * Eliminar foto del tarotista
 */
export const eliminarFotoTarotista = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const { id } = req.params;

    // Verificar que el tarotista existe
    const tarotista = await Tarotista.findByPk(id);
    if (!tarotista) {
      return res.status(404).json({ message: "Tarotista no encontrado" });
    }

    // Verificar que tiene una foto
    if (!tarotista.foto_perfil) {
      return res
        .status(400)
        .json({ message: "El tarotista no tiene foto registrada" });
    }

    // Eliminar archivo físico
    const rutaImagen = path.join(
      __dirname,
      `../uploads/tarotistas/${path.basename(tarotista.foto_perfil)}`
    );
    if (fs.existsSync(rutaImagen)) {
      fs.unlinkSync(rutaImagen);
    }

    // Actualizar tarotista
    await tarotista.update({
      foto_perfil: null,
    });

    return res.status(200).json({
      message: "Foto del tarotista eliminada correctamente",
    });
  } catch (error: any) {
    console.error("Error eliminando foto del tarotista:", error);
    return res.status(500).json({
      message: "Error eliminando la foto del tarotista",
      error: error.message,
    });
  }
};

/**
 * Obtener la foto del tarotista
 */
export const obtenerFotoTarotista = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const { id } = req.params;

    const tarotista = await Tarotista.findByPk(id, {
      attributes: ["id", "nombre", "foto_perfil"],
    });

    if (!tarotista) {
      return res.status(404).json({ message: "Tarotista no encontrado" });
    }

    if (!tarotista.foto_perfil) {
      return res
        .status(404)
        .json({ message: "El tarotista no tiene foto registrada" });
    }

    // Construir la ruta absoluta del archivo
    const rutaAbsoluta = path.join(
      __dirname,
      "../uploads/tarotistas",
      path.basename(tarotista.foto_perfil)
    );

    // Verificar si el archivo existe
    if (!fs.existsSync(rutaAbsoluta)) {
      return res.status(404).json({
        message: "Archivo de imagen no encontrado en el servidor",
      });
    }

    // Obtener el tipo MIME basado en la extensión
    const extension = path.extname(rutaAbsoluta).toLowerCase();
    let contentType = "image/jpeg";

    if (extension === ".png") {
      contentType = "image/png";
    } else if (extension === ".jpg" || extension === ".jpeg") {
      contentType = "image/jpeg";
    }

    // Configurar los headers para la imagen
    res.setHeader("Content-Type", contentType);

    // Enviar el archivo directamente como respuesta
    return res.sendFile(rutaAbsoluta);
  } catch (error: any) {
    console.error("Error obteniendo foto del tarotista:", error);
    return res.status(500).json({
      message: "Error obteniendo la foto del tarotista",
      error: error.message,
    });
  }
};
export const incrementarConsultasTarotista = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id || isNaN(Number(id))) {
      return res.status(400).json({
        error: 'ID de tarotista inválido'
      });
    }

    // Verificar que el tarotista existe
    const [tarotista] = await sequelize.query(
      'SELECT id, cantidad_consultas FROM tarotistas WHERE id = :id',
      {
        replacements: { id },
        type: QueryTypes.SELECT
      }
    ) as any[];

    if (!tarotista) {
      return res.status(404).json({
        error: 'Tarotista no encontrado'
      });
    }

    // Incrementar las consultas
    const [results, metadata] = await sequelize.query(
      'UPDATE tarotistas SET cantidad_consultas = cantidad_consultas + 1 WHERE id = :id',
      {
        replacements: { id },
        type: QueryTypes.UPDATE
      }
    );

    const affectedRows = metadata as number;

    if (affectedRows === 0) {
      return res.status(500).json({
        error: 'No se pudo incrementar las consultas'
      });
    }

    // Obtener los datos actualizados
    const [tarotistaActualizado] = await sequelize.query(
      'SELECT * FROM tarotistas WHERE id = :id',
      {
        replacements: { id },
        type: QueryTypes.SELECT
      }
    ) as any[];

    console.log(`✅ Consultas incrementadas para tarotista ID: ${id}`);
    
    res.status(200).json({
      message: 'Consultas incrementadas exitosamente',
      tarotista: tarotistaActualizado,
      nuevaCantidadConsultas: tarotistaActualizado.cantidad_consultas
    });

  } catch (error) {
    console.error('❌ Error incrementando consultas:', error);
    res.status(500).json({
      error: 'Error interno del servidor al incrementar consultas'
    });
  }
};