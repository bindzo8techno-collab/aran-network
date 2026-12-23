import React from 'react';
import Link from 'next/link';
import type { BreadcrumbItem } from '../types';
import { ChevronRightIcon } from './icons';
import JsonLd from '@/components/JsonLd';
import { SITE_URL } from '@/lib/seo';

interface BreadcrumbProps {
  items: BreadcrumbItem[];
}

const Breadcrumb: React.FC<BreadcrumbProps> = ({ items }) => {
  if (!items || items.length === 0) {
    return null;
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      ...(item.path ? { item: new URL(item.path, SITE_URL).toString() } : {}),
    })),
  };

  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <section className="bg-secondary border-b border-gray-200">
        <div className="container mx-auto py-4 px-4 sm:px-6 lg:px-8">
          <nav className="flex min-w-0 overflow-hidden" aria-label="Breadcrumb">
            <ol className="flex w-full min-w-0 items-center gap-2 whitespace-nowrap">
              {items.map((item, index) => {
                const isCurrent = index === items.length - 1;
                const hideOnSmallScreen =
                  items.length > 3 && index > 1 && !isCurrent;

                return (
                  <li
                    key={`${item.name}-${index}`}
                    className={`min-w-0 ${
                      hideOnSmallScreen
                        ? "hidden sm:list-item"
                        : isCurrent
                          ? "flex-1"
                          : "shrink-0"
                    }`}
                  >
                    <div
                      className={`flex items-center text-sm ${
                        isCurrent ? "min-w-0" : "shrink-0"
                      }`}
                    >
                      {index !== 0 && (
                        <ChevronRightIcon className="size-4 shrink-0 text-gray-400" />
                      )}
                      {item.path ? (
                        <Link
                          href={item.path}
                          title={isCurrent ? item.name : undefined}
                          aria-current={isCurrent ? "page" : undefined}
                          className={`font-medium text-gray-600 transition-colors hover:text-primary ${
                            isCurrent ? "min-w-0 truncate" : "whitespace-nowrap"
                          }`}
                        >
                          {item.name}
                        </Link>
                      ) : (
                        <span
                          title={item.name}
                          aria-current={isCurrent ? "page" : undefined}
                          className={`font-medium text-dark ${
                            isCurrent ? "min-w-0 truncate" : "whitespace-nowrap"
                          }`}
                        >
                          {item.name}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
      </section>
    </>
  );
};

export default Breadcrumb;
