import { useEffect, useState } from "react";
import { PageHeader } from "../../components/common/PageHeader";
import { BusinessCard } from "../../components/business/BusinessCard";
import { getOwnerBusinesses } from "../../api/owner";

export const ManageMenuPage = () => {
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getOwnerBusinesses()
      .then((data) => setBusinesses(data || []))
      .catch((err) => setError(err.message || "Could not load businesses"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen px-3 pt-3 pb-28">
      <PageHeader title="My Businesses" showBack={false} />
      <p className="mt-1 px-1 text-xs text-secondary">
        Tap a business card to edit its profile and menu.
      </p>

      {loading && (
        <p className="mt-8 text-center text-sm text-secondary">
          Loading your businesses...
        </p>
      )}

      {error && (
        <p className="mt-6 text-center text-sm font-medium text-red-500">
          {error}
        </p>
      )}

      {!loading && !error && businesses.length === 0 && (
        <div className="mt-10 rounded-2xl border border-gray-200 bg-white p-6 text-center">
          <p className="text-sm font-medium text-primary">
            No businesses linked to your account yet.
          </p>
        </div>
      )}

      <div className="mt-4 flex flex-col gap-3">
        {businesses.map((business) => (
          <BusinessCard key={business.id} business={business} />
        ))}
      </div>
    </div>
  );
};
