import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getBusinessById } from "../../api/businesses";
import { getFavorites, toggleFavorite } from "../../api/favorites";
import { getMenuById } from "../../api/menus";
import { uploadBusinessImage, saveBusinessFull } from "../../api/owner";
import { useAuth } from "../../context/AuthContext";
import { BusinessProfile } from "../../components/business/BusinessProfile";
import { SpecialMenu } from "../../components/business/SpecialMenu";
import { DiscoverMenu } from "../../components/business/DiscoverMenu";
import { BusinessInfo } from "../../components/business/BusinessInfo";
import { KeepInMind } from "../../components/business/KeepInMind";
import { EditModal } from "../../components/owner/EditModal";
import { SortableListInput } from "../../components/owner/SortableListInput";
import { DayWiseHoursInput } from "../../components/owner/DayWiseHoursInput";

const inputClass =
  "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-primary outline-none focus:border-primary";
const labelClass = "mb-1 block text-xs font-medium text-secondary";

const makeTempId = (prefix) =>
  `temp_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

const MAX_IMAGE_SIZE_BYTES = 500 * 1024; // 500 KB
const MAX_SECTION_IMAGES = 5;
const MAX_SPECIAL_ITEMS = 5;

const formatFileSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.ceil(bytes / 1024)} KB`;
};

export const BusinessPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { owner, isOwner } = useAuth();

  const [business, setBusiness] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [menuCategories, setMenuCategories] = useState([]);
  const [specialMenu, setSpecialMenu] = useState([]);

  // Draft tracking: edits stay local until user clicks Save Changes
  const [isDirty, setIsDirty] = useState(false);
  const [savingAll, setSavingAll] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveNotice, setSaveNotice] = useState("");
  const [showDiscardPopup, setShowDiscardPopup] = useState(false);
  // Map of blob URL -> { file, folder } for images waiting to upload on Save
  const pendingFilesRef = useRef({});
  const originalSnapshotRef = useRef(null);

  // Active edit modal state: { type, title, ...data } | null
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (filePreview) URL.revokeObjectURL(filePreview);
    };
  }, [filePreview]);

  const handleImageFileChange = (e) => {
    const selected = e.target.files?.[0] || null;
    if (!selected) {
      setFile(null);
      setFilePreview("");
      return;
    }
    if (selected.size > MAX_IMAGE_SIZE_BYTES) {
      e.target.value = "";
      setFile(null);
      setFilePreview("");
      setError(
        `Image size must be 500 KB or less (selected: ${formatFileSize(selected.size)}).`,
      );
      return;
    }
    setError("");
    setFile(selected);
    setFilePreview(URL.createObjectURL(selected));
  };

  const isEditable = Boolean(
    isOwner &&
      ((owner?.business_uids && owner.business_uids.includes(id)) ||
        owner?.business_uid === id),
  );

  const loadData = useCallback(async () => {
    if (!id) return;
    const [businessData, menuData, favoriteData] = await Promise.all([
      getBusinessById(id),
      getMenuById(id),
      getFavorites(),
    ]);
    const specials = menuData?.specialMenu || [];
    const categories = menuData?.categories || [];
    setBusiness(businessData);
    setSpecialMenu(specials);
    setMenuCategories(categories);
    setFavorites(favoriteData);
    originalSnapshotRef.current = {
      business: structuredClone(businessData),
      specialMenu: structuredClone(specials),
      menuCategories: structuredClone(categories),
    };
    pendingFilesRef.current = {};
    setIsDirty(false);
    setSaveError("");
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Warn on browser refresh/tab close when unsaved changes exist
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const markDirty = () => {
    setIsDirty(true);
    setSaveNotice("");
    setSaveError("");
  };

  const handleFavoriteToggle = async () => {
    await toggleFavorite(business.id);
    const updatedFavorites = await getFavorites();
    setFavorites(updatedFavorites);
  };

  const stageFile = (selectedFile, folder) => {
    const previewUrl = URL.createObjectURL(selectedFile);
    pendingFilesRef.current[previewUrl] = { file: selectedFile, folder };
    return previewUrl;
  };

  const closeModal = () => {
    setModal(null);
    setForm({});
    setFile(null);
    setFilePreview("");
    setError("");
  };

  const openBusinessEdit = (field) => {
    setError("");
    setFile(null);
    setFilePreview("");
    if (field === "coverImage") {
      setModal({ type: "coverImage", title: "Change Display Image" });
      setForm({});
    } else if (field === "cuisines") {
      setModal({ type: "cuisines", title: "Edit Cuisines" });
      setForm({ cuisines: [...(business.cuisines || [])] });
    } else if (field === "identity") {
      setModal({ type: "identity", title: "Edit Business Name" });
      setForm({ name: business.name || "", tagline: business.tagline || "" });
    } else if (field === "address") {
      setModal({ type: "address", title: "Edit Location" });
      setForm({
        area: business.address?.area || "",
        city: business.address?.city || "",
        full: business.address?.full || "",
      });
    } else if (field === "hours") {
      setModal({ type: "hours", title: "Edit Open Hours & Status" });
      setForm({
        isOpen: Boolean(business.openingHours?.isOpen),
        schedule: structuredClone(business.openingHours?.schedule || {}),
      });
    } else if (field === "features") {
      setModal({ type: "features", title: "Edit Features" });
      setForm({ features: [...(business.features || [])] });
    }
  };

  // Apply modal edits to LOCAL DRAFT STATE ONLY (no database call yet)
  const handleApplyEdit = () => {
    if (!modal || !business) return;
    setError("");

    try {
      if (modal.type === "coverImage") {
        if (!file) throw new Error("Please select an image file");
        const previewUrl = stageFile(file, "businesses");
        setBusiness((prev) => ({
          ...prev,
          coverImage: previewUrl,
          _coverImagePath: previewUrl,
        }));
      } else if (modal.type === "cuisines") {
        const cuisines = (form.cuisines || [])
          .map((s) => s.trim())
          .filter(Boolean);
        setBusiness((prev) => ({ ...prev, cuisines }));
      } else if (modal.type === "identity") {
        setBusiness((prev) => ({
          ...prev,
          name: form.name.trim(),
          tagline: (form.tagline || "").trim(),
        }));
      } else if (modal.type === "address") {
        setBusiness((prev) => ({
          ...prev,
          address: {
            ...(prev.address || {}),
            area: form.area,
            city: form.city,
            full: form.full,
          },
        }));
      } else if (modal.type === "hours") {
        const schedule = form.schedule || {};
        const firstOpenDay = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
          .map((k) => schedule[k])
          .find((d) => d && !d.isClosed && (d.open || d.close));
        setBusiness((prev) => ({
          ...prev,
          openingHours: {
            ...(prev.openingHours || {}),
            open: firstOpenDay?.open || prev.openingHours?.open || "",
            close: firstOpenDay?.close || prev.openingHours?.close || "",
            isOpen: Boolean(form.isOpen),
            schedule,
          },
        }));
      } else if (modal.type === "features") {
        const features = (form.features || [])
          .map((s) => s.trim())
          .filter(Boolean);
        setBusiness((prev) => ({ ...prev, features }));
      } else if (modal.type === "specialItem") {
        if (!modal.item && specialMenu.length >= MAX_SPECIAL_ITEMS) {
          throw new Error(
            `You can add up to ${MAX_SPECIAL_ITEMS} special menu items.`,
          );
        }
        let imageUrl = modal.item?.image || "";
        let imagePath = modal.item?.imagePath || "";
        if (file) {
          const previewUrl = stageFile(file, "items");
          imageUrl = previewUrl;
          imagePath = previewUrl;
        }
        const updatedItem = {
          id: modal.item?.id || makeTempId("sp"),
          name: form.name.trim(),
          price: Number(form.price) || 0,
          image: imageUrl,
          imagePath,
        };
        setSpecialMenu((prev) =>
          modal.item
            ? prev.map((it) => (it.id === modal.item.id ? updatedItem : it))
            : [...prev, updatedItem],
        );
      } else if (modal.type === "section") {
        if (modal.section) {
          setMenuCategories((prev) =>
            prev.map((sec) =>
              sec.id === modal.section.id
                ? { ...sec, name: form.name.trim() }
                : sec,
            ),
          );
        } else {
          setMenuCategories((prev) => [
            ...prev,
            {
              id: makeTempId("sec"),
              name: form.name.trim(),
              categoryImages: [],
              items: [],
            },
          ]);
        }
      } else if (modal.type === "sectionImage") {
        if (!file) throw new Error("Please select an image file");
        const targetSection = menuCategories.find(
          (sec) => sec.id === modal.section.id,
        );
        if ((targetSection?.categoryImages?.length || 0) >= MAX_SECTION_IMAGES) {
          throw new Error(
            `You can add up to ${MAX_SECTION_IMAGES} images per section.`,
          );
        }
        const previewUrl = stageFile(file, "categories");
        setMenuCategories((prev) =>
          prev.map((sec) =>
            sec.id === modal.section.id
              ? {
                  ...sec,
                  categoryImages: [
                    ...(sec.categoryImages || []),
                    { id: makeTempId("img"), image: previewUrl, path: previewUrl },
                  ],
                }
              : sec,
          ),
        );
      } else if (modal.type === "item") {
        const updatedItem = {
          id: modal.item?.id || makeTempId("item"),
          name: form.name.trim(),
          price: Number(form.price) || 0,
        };
        setMenuCategories((prev) =>
          prev.map((sec) => {
            if (sec.id !== modal.section.id) return sec;
            const items = modal.item
              ? sec.items.map((it) =>
                  it.id === modal.item.id ? updatedItem : it,
                )
              : [...sec.items, updatedItem];
            return { ...sec, items };
          }),
        );
      }

      markDirty();
      closeModal();
    } catch (err) {
      setError(err.message || "Could not apply change");
    }
  };

  const handleApplyDelete = () => {
    if (!modal) return;
    if (modal.type === "specialItem" && modal.item) {
      setSpecialMenu((prev) => prev.filter((it) => it.id !== modal.item.id));
    } else if (modal.type === "item" && modal.item) {
      setMenuCategories((prev) =>
        prev.map((sec) =>
          sec.id === modal.section.id
            ? { ...sec, items: sec.items.filter((it) => it.id !== modal.item.id) }
            : sec,
        ),
      );
    } else if (modal.type === "section" && modal.section) {
      setMenuCategories((prev) =>
        prev.filter((sec) => sec.id !== modal.section.id),
      );
    }
    markDirty();
    closeModal();
  };

  const handleDeleteSectionImage = (section, imageIndex) => {
    setMenuCategories((prev) =>
      prev.map((sec) =>
        sec.id === section.id
          ? {
              ...sec,
              categoryImages: (sec.categoryImages || []).filter(
                (_, idx) => idx !== imageIndex,
              ),
            }
          : sec,
      ),
    );
    markDirty();
  };

  const handleReorderSections = (newSectionIds) => {
    setMenuCategories((prev) => {
      const byId = new Map(prev.map((c) => [c.id, c]));
      return newSectionIds.map((sid) => byId.get(sid)).filter(Boolean);
    });
    markDirty();
  };

  // Upload any pending local image files and save EVERYTHING in one API call
  const handleSaveAll = async () => {
    if (!business) return;
    setSavingAll(true);
    setSaveError("");
    setSaveNotice("");

    try {
      const uploadedPaths = {};
      const resolvePath = async (value) => {
        if (!value) return value;
        if (uploadedPaths[value]) return uploadedPaths[value];
        const pending = pendingFilesRef.current[value];
        if (pending) {
          const uploaded = await uploadBusinessImage(
            business.id,
            pending.file,
            pending.folder,
          );
          uploadedPaths[value] = uploaded.path;
          return uploaded.path;
        }
        return value;
      };

      const coverImagePath = business._coverImagePath
        ? await resolvePath(business._coverImagePath)
        : undefined;

      const resolvedSpecials = await Promise.all(
        specialMenu.map(async (sp) => ({
          id: sp.id,
          name: sp.name,
          price: Number(sp.price) || 0,
          imagePath: sp.imagePath ? await resolvePath(sp.imagePath) : undefined,
        })),
      );

      const resolvedCategories = await Promise.all(
        menuCategories.map(async (cat) => ({
          id: cat.id,
          name: cat.name,
          images: await Promise.all(
            (cat.categoryImages || []).map((img) => resolvePath(img.path)),
          ),
          items: (cat.items || []).map((it) => ({
            id: it.id,
            name: it.name,
            price: Number(it.price) || 0,
          })),
        })),
      );

      const saved = await saveBusinessFull(business.id, {
        business: {
          name: business.name,
          tagline: business.tagline,
          cuisines: business.cuisines,
          coverImagePath,
          address: business.address,
          openingHours: business.openingHours,
          features: business.features,
        },
        specialMenu: resolvedSpecials,
        categories: resolvedCategories,
      });

      // Sync state cleanly from server response
      const nextBiz = saved.business;
      const nextSpecials = saved.menu?.specialMenu || [];
      const nextCats = saved.menu?.categories || [];
      setBusiness(nextBiz);
      setSpecialMenu(nextSpecials);
      setMenuCategories(nextCats);
      originalSnapshotRef.current = {
        business: structuredClone(nextBiz),
        specialMenu: structuredClone(nextSpecials),
        menuCategories: structuredClone(nextCats),
      };
      pendingFilesRef.current = {};
      setIsDirty(false);
      setSaveNotice("Changes saved");
    } catch (err) {
      setSaveError(err.message || "Failed to save changes");
    } finally {
      setSavingAll(false);
    }
  };

  const handleDiscardChanges = () => {
    const snap = originalSnapshotRef.current;
    if (snap) {
      setBusiness(structuredClone(snap.business));
      setSpecialMenu(structuredClone(snap.specialMenu));
      setMenuCategories(structuredClone(snap.menuCategories));
    }
    pendingFilesRef.current = {};
    setIsDirty(false);
    setSaveError("");
    setSaveNotice("");
    setShowDiscardPopup(false);
  };

  const handleBack = () => {
    if (isEditable && isDirty) {
      setShowDiscardPopup(true);
      return;
    }
    if (isEditable) {
      navigate("/owner/manage");
    } else if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/");
    }
  };

  if (!business) return null;

  const canDelete =
    (modal?.type === "specialItem" && modal.item) ||
    (modal?.type === "item" && modal.item) ||
    (modal?.type === "section" && modal.section);

  return (
    <div className={`px-3 mt-3 ${isEditable && isDirty ? "pb-24" : "mb-3"}`}>
      <BusinessProfile
        business={business}
        isFavorite={favorites.includes(business.id)}
        onFavoriteToggle={handleFavoriteToggle}
        isEditable={isEditable}
        onEdit={openBusinessEdit}
        onBack={handleBack}
      />

      {isEditable && saveNotice && !isDirty && (
        <div className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-xs font-medium text-green-700">
          {saveNotice}
        </div>
      )}

      <SpecialMenu
        items={specialMenu}
        isEditable={isEditable}
        maxItems={MAX_SPECIAL_ITEMS}
        onEditItem={(item) => {
          setError("");
          setFile(null);
          setFilePreview("");
          setModal({ type: "specialItem", title: "Edit Special Item", item });
          setForm({ name: item.name || "", price: item.price ?? "" });
        }}
        onAddItem={() => {
          if (specialMenu.length >= MAX_SPECIAL_ITEMS) return;
          setError("");
          setFile(null);
          setFilePreview("");
          setModal({ type: "specialItem", title: "Add Special Item" });
          setForm({ name: "", price: "" });
        }}
      />
      <DiscoverMenu
        menuCategories={menuCategories}
        isEditable={isEditable}
        onAddSection={() => {
          setError("");
          setModal({ type: "section", title: "Add Menu Section" });
          setForm({ name: "" });
        }}
        onEditSection={(section) => {
          setError("");
          setModal({ type: "section", title: "Edit Menu Section", section });
          setForm({ name: section.name || "" });
        }}
        onAddSectionImage={(section) => {
          if ((section.categoryImages?.length || 0) >= MAX_SECTION_IMAGES) {
            return;
          }
          setError("");
          setFile(null);
          setFilePreview("");
          setModal({
            type: "sectionImage",
            title: `Upload Photo — ${section.name}`,
            section,
          });
        }}
        onDeleteSectionImage={handleDeleteSectionImage}
        onReorderSections={handleReorderSections}
        onAddItem={(section) => {
          setError("");
          setModal({
            type: "item",
            title: `Add Item to ${section.name}`,
            section,
          });
          setForm({ name: "", price: "" });
        }}
        onEditItem={(section, item) => {
          setError("");
          setModal({ type: "item", title: "Edit Menu Item", section, item });
          setForm({ name: item.name || "", price: item.price ?? "" });
        }}
      />
      <BusinessInfo business={business} />
      {!isEditable && <KeepInMind />}

      {/* Sticky Save Bar shown only when owner has unsaved edits */}
      {isEditable && isDirty && (
        <div className="fixed bottom-4 left-4 right-4 z-40 rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-lg">
          {saveError && (
            <p className="mb-2 text-xs font-medium text-red-500">{saveError}</p>
          )}
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-secondary">
              You have unsaved changes
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={savingAll}
                onClick={handleDiscardChanges}
                className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-primary hover:bg-gray-50 disabled:opacity-50"
              >
                Discard
              </button>
              <button
                type="button"
                disabled={savingAll}
                onClick={handleSaveAll}
                className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
              >
                {savingAll ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unsaved changes confirmation popup on Back */}
      {showDiscardPopup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setShowDiscardPopup(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-primary">
              Unsaved Changes
            </h3>
            <p className="mt-1.5 text-sm text-secondary">
              You have unsaved edits. If you go back now, your changes will be
              lost.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDiscardPopup(false)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-primary hover:bg-gray-50"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDiscardPopup(false);
                  navigate("/owner/manage");
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}

      <EditModal
        open={Boolean(modal)}
        title={modal?.title || ""}
        onClose={closeModal}
        onSave={handleApplyEdit}
        onDelete={canDelete ? handleApplyDelete : undefined}
        saving={false}
      >
        {(modal?.type === "coverImage" || modal?.type === "sectionImage") && (
          <div>
            <label className={labelClass}>Choose Image</label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleImageFileChange}
              className={inputClass}
            />
            <p className="mt-1 text-[11px] text-secondary">
              {modal?.type === "sectionImage"
                ? `Max ${MAX_SECTION_IMAGES} images per section, 500 KB each. Uploaded when you click Save Changes.`
                : "Max size: 500 KB. Uploaded when you click Save Changes."}
            </p>
            {(filePreview ||
              (modal?.type === "coverImage" && business?.coverImage)) && (
              <div className="mt-2 overflow-hidden rounded-lg border border-gray-200 bg-gray-50 p-2">
                <img
                  src={filePreview || business.coverImage}
                  alt="Preview"
                  className="h-36 w-full rounded-md object-cover"
                />
                {file && (
                  <p className="mt-1.5 truncate text-[11px] text-secondary">
                    {file.name} ({formatFileSize(file.size)})
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {modal?.type === "cuisines" && (
          <SortableListInput
            label="Cuisines (drag handle to reorder)"
            items={form.cuisines || []}
            onChange={(next) => setForm({ ...form, cuisines: next })}
            placeholder="e.g. North Indian"
            addLabel="Add Cuisine"
          />
        )}

        {modal?.type === "identity" && (
          <>
            <div>
              <label className={labelClass}>Business Name</label>
              <input
                className={inputClass}
                value={form.name || ""}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className={labelClass}>Tagline / Description</label>
              <input
                className={inputClass}
                value={form.tagline || ""}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              />
            </div>
          </>
        )}

        {modal?.type === "address" && (
          <>
            <div>
              <label className={labelClass}>Area</label>
              <input
                className={inputClass}
                value={form.area || ""}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>City</label>
              <input
                className={inputClass}
                value={form.city || ""}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>Full Address</label>
              <textarea
                rows={2}
                className={inputClass}
                value={form.full || ""}
                onChange={(e) => setForm({ ...form, full: e.target.value })}
              />
            </div>
          </>
        )}

        {modal?.type === "hours" && (
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm text-primary">
              <input
                type="checkbox"
                checked={Boolean(form.isOpen)}
                onChange={(e) => setForm({ ...form, isOpen: e.target.checked })}
              />
              Currently Open
            </label>
            <DayWiseHoursInput
              schedule={form.schedule || {}}
              onChange={(next) => setForm({ ...form, schedule: next })}
            />
          </div>
        )}

        {modal?.type === "features" && (
          <SortableListInput
            label="Features (drag handle to reorder)"
            items={form.features || []}
            onChange={(next) => setForm({ ...form, features: next })}
            placeholder="e.g. Valet Parking"
            addLabel="Add Feature"
          />
        )}

        {modal?.type === "section" && (
          <div>
            <label className={labelClass}>Section Name</label>
            <input
              className={inputClass}
              value={form.name || ""}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Starters"
              required
            />
          </div>
        )}

        {(modal?.type === "item" || modal?.type === "specialItem") && (
          <>
            <div>
              <label className={labelClass}>Dish Name</label>
              <input
                className={inputClass}
                value={form.name || ""}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Butter Chicken"
                required
              />
            </div>
            <div>
              <label className={labelClass}>Price (₹)</label>
              <input
                type="number"
                className={inputClass}
                value={form.price ?? ""}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="320"
                required
              />
            </div>
            {modal?.type === "specialItem" && (
              <div>
                <label className={labelClass}>Dish Image (optional)</label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleImageFileChange}
                  className={inputClass}
                />
                <p className="mt-1 text-[11px] text-secondary">
                  Max size: 500 KB.
                </p>
                {(filePreview || modal.item?.image) && (
                  <div className="mt-2 overflow-hidden rounded-lg border border-gray-200 bg-gray-50 p-2">
                    <img
                      src={filePreview || modal.item.image}
                      alt={form.name || modal.item?.name || "Dish preview"}
                      className="h-32 w-full rounded-md object-cover"
                    />
                    {file && (
                      <p className="mt-1.5 truncate text-[11px] text-secondary">
                        {file.name} ({formatFileSize(file.size)})
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {error && <p className="text-xs font-medium text-red-500">{error}</p>}
      </EditModal>
    </div>
  );
};
