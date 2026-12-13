import AuthSlider from "@/components/auth/AuthSlider";

export default function RegisterPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <h1 className="sr-only">Changuito: crear cuenta</h1>
      <AuthSlider initialMode="register" />
    </main>
  );
}
