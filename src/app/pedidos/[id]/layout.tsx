// Layout para export estático (mobile)
export const dynamic = 'force-dynamic';
export const dynamicParams = true;

export async function generateStaticParams() {
  return [];
}

export default function PedidoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

