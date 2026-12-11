import EditResourcePage from "../../[resource]/[id]/page";

export default async function EditReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return EditResourcePage({ params: Promise.resolve({ resource: "reviews", id }) });
}
