import Link from "next/link";

export default function NoEncontrado() {
  return (
    <main className="aviso aviso-pagina">
      <span className="aviso-ko" lang="ko">없음</span>
      <h1>No encontré eso</h1>
      <Link href="/" className="boton">
        Ir a Explorar
      </Link>
    </main>
  );
}
