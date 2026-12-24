import { DataTypes } from "sequelize";
import sequelize from "../config/dbConexao.js";

const Contatos = sequelize.define("Contatos", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  nome: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notNull: { msg: "Nome é obrigatório" },
      notEmpty: { msg: "Nome não pode ser enviado em branco" }
    }
  },
  sobrenome: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notNull: { msg: "Sobrenome é obrigatório" },
      notEmpty: { msg: "Sobrenome não pode ser enviado em branco" }
    }
  },
   apelido:{
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notNull: { msg: "Apelido é obrigatório" },
      notEmpty: { msg: "Apelido não pode ser enviado em branco" }
    }
  },
   telefone:{
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notNull: { msg: "Telefone é obrigatório" },
      notEmpty: { msg: "Telefone não pode ser enviado em branco" }
    }
  },
   telefoneSecundario:{
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notNull: { msg: "Telefone secundário é obrigatório" },
      notEmpty: { msg: "Telefone secundário não pode ser enviado em branco" }
    }
  },
   email:{
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notNull: { msg: "Email é obrigatório" },
      notEmpty: { msg: "Email não pode ser enviado em branco" }
    }
  },
  dataNascimento : {
    type: DataTypes.DATE,
    allowNull: false,
    validate: {
      notNull: { msg: "Data de nascimento é obrigatória" },
      notEmpty: { msg: "Data de nascimento não pode ser enviada em branco" }
    }
  },
  foto: {
    type: DataTypes.STRING,
    allowNull: true
  },
  empresa: {
    type: DataTypes.STRING,
    allowNull: true
  },
  cargo: {
    type: DataTypes.STRING,
    allowNull: true
  },
  grupo: {
    type: DataTypes.STRING,
    allowNull: true
  },
  endereco: {
    type: DataTypes.STRING,
    allowNull: true
  },
  cidade: {
    type: DataTypes.STRING,
    allowNull: true
  },
  redeSocial: {
    type: DataTypes.STRING,
    allowNull: true
  },
  notas: {
    type: DataTypes.STRING,
    allowNull: true
  },
  favorito: {
    type: DataTypes.BOOLEAN,
    allowNull: true
  }
}, {
  tableName: "Contatos",
  timestamps: false
});

export default Contatos;
