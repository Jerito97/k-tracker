import { Ficha } from "@/components/Ficha";

export const dynamic = "force-dynamic";

export default function Page({ params }: { params: { id: string } }) {
  return <Ficha media="movie" id={Number(params.id)} />;
}
