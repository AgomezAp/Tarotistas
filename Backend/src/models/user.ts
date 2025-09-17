import { DataTypes, Model } from "sequelize";
import sequelize from "../database/connection";
import bcrypt from "bcryptjs";

export class Usuario extends Model {
  public id!: number;
  public correo!: string;
  public contrasena!: string;

  // Método para verificar contraseña
  public async verificarContraseña(contrasena: string): Promise<boolean> {
    return await bcrypt.compare(contrasena, this.contrasena);
  }
}

Usuario.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    correo: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    contrasena: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: "usuarios",
    timestamps: true, // Para tener createdAt y updatedAt
    hooks: {
      // Hook para encriptar la contraseña antes de guardar
      beforeCreate: async (usuario: Usuario) => {
        if (usuario.contrasena) {
          const salt = await bcrypt.genSalt(10);
          usuario.contrasena = await bcrypt.hash(usuario.contrasena, salt);
        }
      },
      beforeUpdate: async (usuario: Usuario) => {
        if (usuario.changed('contrasena')) {
          const salt = await bcrypt.genSalt(10);
          usuario.contrasena = await bcrypt.hash(usuario.contrasena, salt);
        }
      },
    },
  }
);

export default Usuario;