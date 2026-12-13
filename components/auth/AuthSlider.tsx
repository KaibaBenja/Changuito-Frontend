"use client";

import { useState } from "react";
import { Changuito, type ChanguitoState } from "./Changuito";
import LoginForm from "./LoginForm";
import RegisterForm from "./RegisterForm";
import styles from "./AuthSlider.module.css";

type Mode = "login" | "register";

export default function AuthSlider({ initialMode }: { initialMode: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [loginMascot, setLoginMascot] = useState<ChanguitoState>("idle");
  const [registerMascot, setRegisterMascot] = useState<ChanguitoState>("idle");
  const isRegister = mode === "register";

  function changeMode(next: Mode) {
    setMode(next);
    // Cambia la URL sin recargar
    window.history.replaceState(null, "", next === "login" ? "/login" : "/register");
  }

  return (
    <div className={`${styles.container} ${isRegister ? styles.active : ""}`}>
      {/* ---------- Registro ---------- */}
      <section className={`${styles.formContainer} ${styles.signUp}`} inert={!isRegister}>
        <div className="flex w-full max-w-sm flex-col gap-5">
          {/* En celular el panel verde no se muestra, así que Changuito va arriba del formulario */}
          <Changuito state={registerMascot} className="mx-auto h-auto w-32 md:hidden" />
          <div className="flex flex-col gap-1">
            <h2 className="font-titulo text-2xl font-extrabold">Crear cuenta</h2>
            <p className="text-sm text-texto-suave dark:text-noche-suave">Registrate gratis en menos de un minuto.</p>
          </div>
          <RegisterForm onMascotChange={setRegisterMascot} />
          <p className={`${styles.mobileSwitch} text-center text-sm text-texto-suave dark:text-noche-suave`}>
            ¿Ya tenés cuenta?{" "}
            <button type="button" onClick={() => changeMode("login")} className="font-bold text-verde dark:text-menta hover:underline">
              Iniciá sesión
            </button>
          </p>
        </div>
      </section>

      {/* ---------- Iniciar sesión ---------- */}
      <section className={`${styles.formContainer} ${styles.signIn}`} inert={isRegister}>
        <div className="flex w-full max-w-sm flex-col gap-5">
          {/* En celular el panel verde no se muestra, así que Changuito va arriba del formulario */}
          <Changuito state={loginMascot} className="mx-auto h-auto w-32 md:hidden" />
          <div className="flex flex-col gap-1">
            <h2 className="font-titulo text-2xl font-extrabold">Iniciar sesión</h2>
            <p className="text-sm text-texto-suave dark:text-noche-suave">Ingresá para ver tus listas de compras.</p>
          </div>
          <LoginForm onMascotChange={setLoginMascot} />
          <p className={`${styles.mobileSwitch} text-center text-sm text-texto-suave dark:text-noche-suave`}>
            ¿Sos nuevo en Changuito?{" "}
            <button type="button" onClick={() => changeMode("register")} className="font-bold text-verde dark:text-menta hover:underline">
              Registrate
            </button>
          </p>
        </div>
      </section>

      {/* ---------- Panel verde que se desliza ---------- */}
      <div className={styles.toggleContainer}>
        <div className={styles.toggle}>
          <div className={`${styles.togglePanel} ${styles.toggleLeft}`} inert={!isRegister}>
            <Changuito state={registerMascot} className="h-auto w-52" />
            <p className="max-w-xs leading-relaxed">¿Ya tenés cuenta? Ingresá y seguí comparando precios.</p>
            <button type="button" className={styles.ghostButton} onClick={() => changeMode("login")}>
              Iniciar sesión
            </button>
          </div>

          <div className={`${styles.togglePanel} ${styles.toggleRight}`} inert={isRegister}>
            <Changuito state={loginMascot} className="h-auto w-52" />
            <p className="max-w-xs leading-relaxed">
              Armá tu lista, compará y descubrí dónde te sale más barata tu compra.
            </p>
            <button type="button" className={styles.ghostButton} onClick={() => changeMode("register")}>
              Crear cuenta
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}