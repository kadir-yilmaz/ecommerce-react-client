import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCategoryStore } from '../../store/useCategoryStore';
import { generateCategoryUrl } from '../../utils/slugUtils';
import type { CategoryTreeNode } from '../../models/category';

export const CategoryNav: React.FC = () => {
  const navigate = useNavigate();
  const { categoryTree, loadCategories } = useCategoryStore();
  const [hoveredCategory, setHoveredCategory] = useState<CategoryTreeNode | null>(null);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleSubCategoryClick = (sub: CategoryTreeNode) => {
    setHoveredCategory(null);
    navigate(generateCategoryUrl(sub));
  };

  if (!categoryTree || categoryTree.length === 0) {
    return null;
  }

  return (
    <div className="ddb-nav-wrapper" onMouseLeave={() => setHoveredCategory(null)}>
      {/* 1. Level: Root Categories */}
      <div className="ddb-root-bar">
        <div className="container-xl">
          <ul className="ddb-nav-list">
            {categoryTree.map((cat) => (
              <li
                key={cat.id}
                className={`ddb-nav-item ${hoveredCategory?.id === cat.id ? 'active' : ''}`}
                onMouseEnter={() => setHoveredCategory(cat)}
              >
                <Link to={generateCategoryUrl(cat)} className="ddb-nav-link">
                  {cat.name}
                </Link>
                {/* Active arrow indicator */}
                {hoveredCategory?.id === cat.id && cat.children && cat.children.length > 0 && (
                  <div className="ddb-arrow" />
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 2. Level: Sub Categories */}
      <div
        className={`ddb-sub-bar ${
          hoveredCategory && hoveredCategory.children && hoveredCategory.children.length > 0
            ? 'open'
            : ''
        }`}
      >
        <div className="container-xl">
          {hoveredCategory && hoveredCategory.children && (
            <ul className="ddb-sub-nav-list">
              {hoveredCategory.children.map((sub) => (
                <li key={sub.id} className="ddb-sub-nav-item">
                  <a
                    className="ddb-sub-nav-link"
                    onClick={() => handleSubCategoryClick(sub)}
                  >
                    {sub.name}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
