import { Ficha } from "@/components/Ficha";

export const dynamic = "force-dynamic";

export default function Page({ params }: { params: { id: string } }) {
  return <Ficha media="tv" id={Number(params.id)} />;
}
