import Workspace from '../../../components/Canvas/CanvasHeader';
export default async function CanvasPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <Workspace key={id} canvasId={id} />;
}
