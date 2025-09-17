import { DataTypes, Model } from "sequelize";
import sequelize from "../database/connection";

export class Tarotista extends Model {
  public id!: number;
  public nombre!: string;
  public email!: string;
  public edad!: number;
  public experiencia!: number;
  public especialidades!: string;
  public descripcion!: string;
  public estado!: "online" | "offline";
  public cantidad_consultas!: number;
  public precio!: number;
  public calificacion!: number;
  public cantidad_calificaciones!: number;
  public foto_perfil!: string;
  public phoneNumberMaestro!: string;
  public disponibilidad!: string;
  public pais!: string;
  public ciudad!: string;
  public idiomas!: string;
}

Tarotista.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    nombre: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    edad: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    experiencia: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 1,
    },
    especialidades: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    descripcion: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    estado: {
      type: DataTypes.ENUM("online", "offline"),
      allowNull: false,
      defaultValue: "offline",
    },
    cantidad_consultas: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    precio: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    calificacion: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    cantidad_calificaciones: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    foto_perfil: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    phoneNumberMaestro: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    disponibilidad: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    pais: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    ciudad: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    idiomas: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "tarotistas",
    timestamps: false,
  }
);

export default Tarotista;
