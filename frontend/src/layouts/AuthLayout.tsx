import type { ReactNode } from 'react'
import Icono from '../components/Icono'
import './AuthLayout.css'

/**
 * Marco de "Iniciar sesión" y "Crear cuenta": en escritorio, panel de
 * presentación a la izquierda y formulario a la derecha; en móvil, solo el
 * formulario con el aviso de privacidad al pie.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth">
      <aside className="auth-presentacion">
        <span className="auth-logo">FinSafe</span>

        <div className="auth-mensaje">
          <p className="auth-lema">TU DINERO, EN CALMA</p>
          <p className="auth-titular">
            Todo bajo
            <br />
            tu control.
          </p>
          <p className="auth-bajada">
            Tus finanzas y las de tu grupo,
            <br />
            en un solo lugar.
          </p>
        </div>

        <div className="auth-pie">
          <p className="auth-privacidad">
            <Icono nombre="lock" tamano={20} />
            Tus finanzas, siempre a salvo.
          </p>
          <span className="auth-firma">FinSafe</span>
        </div>
      </aside>

      <main className="auth-acceso">
        <div className="auth-contenido">{children}</div>
        <p className="auth-privacidad auth-privacidad--movil">
          <Icono nombre="lock" tamano={15} />
          Tus finanzas, siempre a salvo.
        </p>
      </main>
    </div>
  )
}
