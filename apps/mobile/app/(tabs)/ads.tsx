import { useCallback, useEffect, useState } from "react";
import { api, ApiRecord } from "../../lib/api";
import { Button, Card, Notice, PageHeader, Screen, Text } from "../../components/ui";

function offersFrom(data: ApiRecord | null): ApiRecord[] {
  const offers = data?.offers ?? data?.ads;
  return Array.isArray(offers)
    ? offers.filter((offer): offer is ApiRecord => typeof offer === "object" && offer !== null && !Array.isArray(offer))
    : [];
}

function offerValue(offer: ApiRecord, keys: string[]) {
  for (const key of keys) {
    const value = offer[key];
    if (typeof value === "string" || typeof value === "number") return String(value);
  }
  return "";
}

export default function AdsScreen() {
  const [data, setData] = useState<ApiRecord | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const loadAds = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api.ads());
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load ads.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadAds(); }, [loadAds]);

  const offers = offersFrom(data);
  return (
    <Screen>
      <PageHeader title="Rewarded ads" subtitle="Optional partner offers, verified by the server." />
      <Notice>
        A tap or video completion alone never awards tokens. Only a verified provider callback can confirm an eligible reward.
      </Notice>
      <Card>
        <Text variant="eyebrow">AVAILABLE OFFERS</Text>
        <Text variant="title">{offers.length ? "Offers from the DUYS server" : "Offers are not available yet"}</Text>
        <Text variant="body">
          {offers.length
            ? "Available offer data is managed by the server. Rewards are subject to provider verification and account limits."
            : "Connect to the DUYS server to see eligible offers and any current limits."}
        </Text>
      </Card>
      {offers.map((offer, index) => {
        const title = offerValue(offer, ["title", "name"]);
        const description = offerValue(offer, ["description", "summary"]);
        const reward = offerValue(offer, ["reward", "rewardAmount", "tokens"]);
        return (
          <Card key={`${title || "offer"}-${index}`}>
            <Text style={{ fontSize: 17, fontWeight: "800" }}>{title || `Offer ${index + 1}`}</Text>
            {description ? <Text variant="body">{description}</Text> : null}
            {reward ? <Text style={{ color: "#b9f568", fontWeight: "700" }}>Server-listed reward · {reward}</Text> : null}
            <Text variant="caption">Open offers only through the verified provider flow; reward confirmation is server-side.</Text>
          </Card>
        );
      })}
      {error ? <Text style={{ color: "#ff9b91" }}>{error}</Text> : null}
      <Button label={loading ? "Loading offers..." : "Refresh offers"} onPress={() => void loadAds()} disabled={loading} />
    </Screen>
  );
}
