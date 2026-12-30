import { useState } from "react";
import { filterMenuItemData } from "../../constants/filters";
import { SearchInput } from "../ui/SearchInput";
import { Filter } from "../ui/Filter";
import { MenuItemsContainer } from "./MenuItemsContainer";

export const DiscoverMenu = ({
  menuCategories = [],
  isEditable = false,
  onEditSection,
  onAddSectionImage,
  onDeleteSectionImage,
  onEditItem,
  onAddItem,
  onAddSection,
  onReorderSections,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilters, setSelectedFilters] = useState({});

  const query = searchQuery.trim().toLowerCase();
  const filteredCategories = menuCategories.filter((category) => {
    const matchesSearch =
      !query ||
      category.name.toLowerCase().includes(query) ||
      category.items.some((item) => item.name.toLowerCase().includes(query));

    return matchesSearch;
  });
  const handleFilterChange = (filterId, checked) => {
    setSelectedFilters((prev) => ({
      ...prev,
      [filterId]: checked,
    }));
  };
  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };
  return (
    <div className="mt-7">
      <div className="sticky top-0 z-20 bg-white py-3 border-b border-gray-100">
        <div className="flex justify-between gap-x-2">
          <SearchInput
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder={"Search dishes..."}
          />
          <Filter
            filterData={filterMenuItemData}
            onChange={handleFilterChange}
            selectedFilters={selectedFilters}
          />
        </div>
      </div>
      <MenuItemsContainer
        menuCategories={filteredCategories}
        isEditable={isEditable}
        canReorder={!query}
        onEditSection={onEditSection}
        onAddSectionImage={onAddSectionImage}
        onDeleteSectionImage={onDeleteSectionImage}
        onEditItem={onEditItem}
        onAddItem={onAddItem}
        onAddSection={onAddSection}
        onReorderSections={onReorderSections}
      />
    </div>
  );
};
