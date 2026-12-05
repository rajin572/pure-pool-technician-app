import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { useSearchPoolsQuery } from "@/api/poolsApi";
import type { PoolListItem } from "@/api/types";
import { AppText } from "@/components/ui/AppText";
import QueryState from "@/components/ui/QueryState";
import tw from "@/lib/tailwind";
import { SearchField } from "./components";

const poolAddress = (p: PoolListItem) => [p.propertyId?.address, p.propertyId?.city].filter(Boolean).join(", ");

/** The field is "Customer Name": show the customer, with the pool after it ("Din Islam Razin · Main Pool"). */
const pickedLabel = (p: PoolListItem) => [p.customerId?.name, p.name].filter(Boolean).join(" · ");

function PoolRow({ pool, onPress }: { pool: PoolListItem; onPress: () => void }) {
  const address = poolAddress(pool);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [tw`p-3 flex-row items-center`, pressed && tw`bg-black/5`]}>
      <View style={tw`w-10 h-10 rounded-lg bg-[#F0F1F3] items-center justify-center`}>
        <AppText weight="bold" cls="text-base text-muted">
          {(pool.customerId?.name ?? pool.name ?? "?").trim().charAt(0).toUpperCase()}
        </AppText>
      </View>
      <View style={tw`w-3`} />
      <View style={tw`flex-1`}>
        <AppText weight="bold" cls="text-sm text-ink" numberOfLines={1}>
          {pool.customerId?.name ?? "Customer"}
        </AppText>
        <AppText weight="medium" cls="text-xs text-body mt-0.5" numberOfLines={1}>
          {pool.name ?? "Pool"}
        </AppText>
        {address ? (
          <AppText weight="medium" cls="text-xs text-nav-muted mt-0.5" numberOfLines={1}>
            {address}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

/**
 * Pool search for Request quote and Emergency (owner decision D-11): the "Customer Name" search field searches
 * `GET /pools?search=` (debounced; the backend returns only the pools with a visit assigned to this technician) and the
 * matches are listed under it. Picking one stores the pool (its `_id` is what the quote / incident call needs).
 */
export default function PoolPicker({
  value,
  onChange,
  hint,
  inputSize,
  hintSize,
  gap,
}: {
  value: PoolListItem | null;
  onChange: (pool: PoolListItem | null) => void;
  hint: string;
  inputSize: number;
  hintSize: number;
  gap: number;
}) {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setSearch(text.trim()), 350);
    return () => clearTimeout(id);
  }, [text]);

  const { data, isFetching, error, refetch } = useSearchPoolsQuery({ search, limit: 8 }, { skip: !open || value !== null });
  const pools = data?.data ?? [];

  const onType = (v: string) => {
    setText(v);
    setOpen(true);
    if (value) onChange(null); // typing again starts a new search
  };

  return (
    <View>
      <SearchField value={value ? pickedLabel(value) : text} onChange={onType} onFocus={() => setOpen(true)} hint={hint} inputSize={inputSize} hintSize={hintSize} gap={gap} />
      {open && !value ? (
        <View style={tw`mt-2 bg-white rounded-[10px] border border-line overflow-hidden`}>
          <QueryState
            isLoading={isFetching && pools.length === 0}
            error={error}
            onRetry={refetch}
            isEmpty={!isFetching && pools.length === 0}
            emptyText="No pools found"
            cls="py-6"
          >
            {pools.map((p, i) => (
              <View key={p._id}>
                {i > 0 ? <View style={tw`h-px bg-line`} /> : null}
                <PoolRow
                  pool={p}
                  onPress={() => {
                    onChange(p);
                    setText(pickedLabel(p));
                    setOpen(false);
                  }}
                />
              </View>
            ))}
          </QueryState>
        </View>
      ) : null}
    </View>
  );
}
