import EditResourcePage from "../../[resource]/[id]/page";

export default async function EditSubscriberPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return EditResourcePage({ params: Promise.resolve({ resource: "subscribers", id }) });
}
