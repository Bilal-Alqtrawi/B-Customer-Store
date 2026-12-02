import InfoPage, { infoMetadata } from "@/storefront/pages/InfoPage";

type Props = { params: Promise<{ locale: string }> };

export const generateMetadata = ({ params }: Props) => infoMetadata(params, "shipping");

export default function Page({ params }: Props) {
  return <InfoPage params={params} slug="shipping" />;
}
