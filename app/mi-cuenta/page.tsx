import { Suspense } from "react";
import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import { ApiError } from "@/lib/api";
import PasswordForm from "@/components/cuenta/PasswordForm";
import ProfileForm from "@/components/cuenta/ProfileForm";
import { getCurrentUser } from "@/lib/user";

export const metadata: Metadata = { title: "Mi cuenta · Changuito" };

export default function MiCuentaPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-titulo text-3xl font-extrabold">Mi cuenta</h1>
      <p className="mt-1 text-texto-suave dark:text-noche-suave">Tus datos en Changuito. Desde acá podés cambiarlos.</p>

      <Suspense fallback={<AccountSkeleton />}>
        <AccountDetails />
      </Suspense>
    </main>
  );
}

async function AccountDetails() {
  let user;
  try {
    user = await getCurrentUser();
  } catch (error) {
    unstable_rethrow(error); // deja pasar el redirect a /salir
    const message = error instanceof ApiError ? error.message : "Ocurrió un error inesperado.";
    return (
      <section className="mt-8 rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-6">
        <p role="alert" className="font-semibold text-naranja-texto dark:text-naranja-claro">No pudimos cargar tus datos.</p>
        <p className="mt-1 text-sm text-texto-suave dark:text-noche-suave">{message}</p>
      </section>
    );
  }

  const initials = `${user.name.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  const memberSince = user.createdAt
    ? new Intl.DateTimeFormat("es-AR", { dateStyle: "long" }).format(new Date(user.createdAt))
    : null;

  const fields = [
    { label: "Rol", value: user.role === "Admin" ? "Administrador" : "Usuario" },
    ...(memberSince ? [{ label: "Miembro desde", value: memberSince }] : []),
  ];

  const cardClass = "rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-6 sm:p-8";

  return (
    <div className="mt-8 flex flex-col gap-6">
      <section aria-label="Datos de la cuenta" className={cardClass}>
        <div className="flex items-center gap-4">
          <span aria-hidden="true"
            className="grid size-16 shrink-0 place-items-center rounded-full bg-mostaza font-titulo text-2xl font-extrabold text-verde">
            {initials}
          </span>
          <div className="min-w-0">
            <p className="truncate font-titulo text-xl font-bold">{user.name} {user.lastName}</p>
            <p className="truncate text-sm text-texto-suave dark:text-noche-suave">{user.email}</p>
          </div>
        </div>

        <dl className="mt-6 grid gap-x-6 gap-y-4 border-t border-borde dark:border-noche-borde pt-6 sm:grid-cols-2">
          {fields.map((field) => (
            <div key={field.label}>
              <dt className="text-xs font-semibold uppercase tracking-wide text-texto-suave dark:text-noche-suave">{field.label}</dt>
              <dd className="mt-0.5 break-words font-medium">{field.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="datos-personales" className={cardClass}>
        <h2 id="datos-personales" className="font-titulo text-xl font-bold">Datos personales</h2>
        <p className="mt-1 text-sm text-texto-suave dark:text-noche-suave">Actualizá tu nombre, apellido o correo electrónico.</p>
        <ProfileForm initial={{ name: user.name, lastName: user.lastName, email: user.email }} />
      </section>

      <section aria-labelledby="contrasena" className={cardClass}>
        <h2 id="contrasena" className="font-titulo text-xl font-bold">Contraseña</h2>
        <p className="mt-1 text-sm text-texto-suave dark:text-noche-suave">Para cambiarla necesitamos tu contraseña actual.</p>
        <PasswordForm />
      </section>
    </div>
  );
}

function AccountSkeleton() {
  return (
    <section aria-busy="true" aria-label="Cargando tus datos"
      className="mt-8 animate-pulse rounded-2xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie p-6 sm:p-8">
      <div className="flex items-center gap-4">
        <span className="size-16 rounded-full bg-crema dark:bg-elevado" />
        <div className="flex flex-col gap-2">
          <span className="h-5 w-48 rounded bg-crema dark:bg-elevado" />
          <span className="h-4 w-36 rounded bg-crema dark:bg-elevado" />
        </div>
      </div>
      <div className="mt-6 grid gap-4 border-t border-borde dark:border-noche-borde pt-6 sm:grid-cols-2">
        {Array.from({ length: 2 }, (_, i) => <span key={i} className="h-10 rounded bg-crema dark:bg-elevado" />)}
      </div>
    </section>
  );
}
