import AuthSlider from "@/components/auth/AuthSlider";

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <h1 className="sr-only">Changuito: iniciar sesión</h1>
      <AuthSlider initialMode="login" />
    </main>
  );
}