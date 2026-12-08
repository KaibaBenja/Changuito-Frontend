export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6">
      <h1 className="font-titulo text-4xl font-extrabold text-verde">Changuito</h1>
      <p className="text-texto-suave">Armá tu lista. Compará. Ahorrá.</p>
      <div className="flex gap-3">
        <button className="h-12 px-5 rounded-xl bg-verde text-white font-bold hover:bg-verde-oscuro">
          Botón principal
        </button>
        <span className="rounded-md bg-naranja px-3 py-2 font-bold text-[#1F1208]">Ahorrás $4.860</span>
        <span className="rounded-md bg-mostaza px-3 py-2 font-semibold text-[#3A2A08]">Etiqueta</span>
      </div>
    </main>
  );
}