import { prisma } from "@/lib/prisma";
import { revalidateStorefront } from "@/lib/revalidate";

export const STANDARD_MENUS = ["header", "footer-1", "footer-2"] as const;

export interface MenuItemNode {
  id: string;
  menuId: string;
  parentId: string | null;
  label: string;
  link: string;
  image: string | null;
  sortOrder: number;
  children: MenuItemNode[];
}

export interface MenuWithTree {
  id: string;
  name: string;
  items: MenuItemNode[];
}

export interface MenuItemSaveInput {
  menuId: string;
  parentId?: string | null;
  label: string;
  link: string;
  image?: string | null;
}

function buildMenuTree(
  rows: Array<{
    id: string;
    menuId: string;
    parentId: string | null;
    label: string;
    link: string;
    image: string | null;
    sortOrder: number;
  }>
): MenuItemNode[] {
  const map = new Map<string, MenuItemNode>();
  for (const r of rows) {
    map.set(r.id, { ...r, children: [] });
  }

  const roots: MenuItemNode[] = [];
  for (const node of map.values()) {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortRecursive = (list: MenuItemNode[]) => {
    list.sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
    for (const item of list) {
      if (item.children.length > 0) {
        sortRecursive(item.children);
      }
    }
  };

  sortRecursive(roots);
  return roots;
}

export async function listMenus(): Promise<MenuWithTree[]> {
  for (const name of STANDARD_MENUS) {
    await prisma.menu.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  const menus = await prisma.menu.findMany({
    orderBy: { name: "asc" },
    include: {
      items: {
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      },
    },
  });

  const orderMap = new Map<string, number>([
    ["header", 0],
    ["footer-1", 1],
    ["footer-2", 2],
  ]);

  return menus
    .sort(
      (a, b) =>
        (orderMap.get(a.name) ?? 99) - (orderMap.get(b.name) ?? 99) ||
        a.name.localeCompare(b.name)
    )
    .map((m) => ({
      id: m.id,
      name: m.name,
      items: buildMenuTree(m.items),
    }));
}

export async function createMenuItem(input: MenuItemSaveInput) {
  const siblingCount = await prisma.menuItem.count({
    where: {
      menuId: input.menuId,
      parentId: input.parentId || null,
    },
  });

  const created = await prisma.menuItem.create({
    data: {
      menuId: input.menuId,
      parentId: input.parentId || null,
      label: input.label.trim(),
      link: input.link.trim(),
      image: input.image?.trim() || null,
      sortOrder: siblingCount,
    },
  });

  await revalidateStorefront(["menus"]);
  return created;
}

export async function updateMenuItem(
  id: string,
  input: Omit<MenuItemSaveInput, "menuId" | "parentId">
) {
  const updated = await prisma.menuItem.update({
    where: { id },
    data: {
      label: input.label.trim(),
      link: input.link.trim(),
      image: input.image?.trim() || null,
    },
  });

  await revalidateStorefront(["menus"]);
  return updated;
}

export async function reorderMenuItems(orderedIds: string[]) {
  await prisma.$transaction(
    orderedIds.map((id, idx) =>
      prisma.menuItem.update({
        where: { id },
        data: { sortOrder: idx },
      })
    )
  );
  await revalidateStorefront(["menus"]);
}

export async function deleteMenuItem(id: string) {
  const target = await prisma.menuItem.findUnique({
    where: { id },
    select: { id: true, menuId: true },
  });
  if (!target) return;

  const allInMenu = await prisma.menuItem.findMany({
    where: { menuId: target.menuId },
    select: { id: true, parentId: true },
  });

  // Collect descendants bottom-up so self-referential FKs delete cleanly
  const toDelete: string[] = [];
  const visit = (currentId: string) => {
    const children = allInMenu.filter((item) => item.parentId === currentId);
    for (const child of children) {
      visit(child.id);
    }
    toDelete.push(currentId);
  };
  visit(id);

  await prisma.$transaction(
    toDelete.map((itemId) => prisma.menuItem.delete({ where: { id: itemId } }))
  );

  await revalidateStorefront(["menus"]);
}
