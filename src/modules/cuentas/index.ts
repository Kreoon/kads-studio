// Módulo cuentas: esta es su única puerta pública. Otros módulos importan solo desde aquí
// (@/modules/cuentas), nunca de ui/, logica/ ni datos/. Ver masterplan:kit-modulos.

export const cuentas = {
  nombre: 'cuentas'
}

export { Entrar as PantallaEntrar, type PropsEntrar } from './ui/Entrar'
