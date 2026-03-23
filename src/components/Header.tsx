'use client';

import styled, { keyframes, css } from 'styled-components';
import { useAppDispatch, useAppSelector } from '@/hooks/store';
import { logoutAsync } from '@/store/slices/authSlice';
import { useRouter } from 'next/navigation';
import { triggerSplash } from '@/hooks/useSplash';
import { SearchBar } from './SearchBar';
import { useEffect, useRef, useState } from 'react';

export interface StatusItem {
  label: string;
  color: string;
}

interface HeaderProps {
  activeBoardTitle: string | null;
  totalBoards: number;
  onAddBoard: () => void;
  searchQuery: string;
  onSearchChange: (v: string) => void;
  showFavoritesOnly: boolean;
  onToggleFavorites: () => void;
  selectedStatus: string | null;
  onSelectStatus: (s: string | null) => void;
  allStatuses: StatusItem[];
}

const Header = ({
  activeBoardTitle,
  totalBoards,
  onAddBoard,
  searchQuery,
  onSearchChange,
  showFavoritesOnly,
  onToggleFavorites,
  selectedStatus,
  onSelectStatus,
  allStatuses,
}: HeaderProps) => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const user = useAppSelector((state) => state.auth.user);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [filtersExpanded, setFiltersExpanded] = useState(true);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const initials = user?.email ? user.email.slice(0, 2).toUpperCase() : 'JR';

  const handleLogout = async () => {
    triggerSplash();
    await new Promise((r) => setTimeout(r, 200));
    await dispatch(logoutAsync());
    router.replace('/login');
  };

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [sidebarOpen]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setFiltersExpanded(true);
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <>
      <Wrapper>
        <TopBar>
          <LeftSection>
            <HamburgerBtn onClick={() => setSidebarOpen(true)} aria-label="Abrir menú">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </HamburgerBtn>
            <Logo>Taskly</Logo>
          </LeftSection>
          <TopActions>
            <IconBtn aria-label="Buscar" $hideOnMobile>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </IconBtn>
            <IconBtn aria-label="Mensajes" $hideOnMobile>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </IconBtn>
            <IconBtn aria-label="Notificaciones" $hideOnMobile>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </IconBtn>
            <UserMenuWrapper ref={userMenuRef}>
              <Avatar onClick={() => setUserMenuOpen(!userMenuOpen)}>{initials}</Avatar>
              {userMenuOpen && (
                <UserDropdown>
                  <UserInfo>
                    <UserEmailText>{user?.email}</UserEmailText>
                  </UserInfo>
                  <DropdownDivider />
                  <DropdownItem onClick={handleLogout}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    Cerrar sesión
                  </DropdownItem>
                </UserDropdown>
              )}
            </UserMenuWrapper>
          </TopActions>
        </TopBar>

        <BoardBar>
          <BoardBarInner>
            <BoardMeta>
              <Breadcrumb>
                <BreadcrumbItem>Mi empresa</BreadcrumbItem>
                <BreadcrumbSep>›</BreadcrumbSep>
                <BreadcrumbItem>Tableros</BreadcrumbItem>
                {activeBoardTitle && (
                  <>
                    <BreadcrumbSep>›</BreadcrumbSep>
                    <BreadcrumbActive>{activeBoardTitle}</BreadcrumbActive>
                  </>
                )}
              </Breadcrumb>
              <TitleRow>
                <BoardTitle>{activeBoardTitle || 'Mis tableros'}</BoardTitle>
                {totalBoards > 0 && (
                  <BoardCountBadge>
                    {totalBoards} tablero{totalBoards !== 1 ? 's' : ''}
                  </BoardCountBadge>
                )}
              </TitleRow>
            </BoardMeta>
            <AddBoardBtn onClick={onAddBoard}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>Nuevo tablero</span>
            </AddBoardBtn>
          </BoardBarInner>
        </BoardBar>

        {totalBoards > 0 && (
          <FilterBar>
            <FilterInner>
              <FilterRow1>
                <SearchWrapper>
                  <SearchBar value={searchQuery} onChange={onSearchChange} />
                </SearchWrapper>
                <FilterActions>
                  <FavBtn $active={showFavoritesOnly} onClick={onToggleFavorites}>
                    {showFavoritesOnly ? '★' : '☆'}
                    <FavLabel>Favoritos</FavLabel>
                  </FavBtn>
                  <FilterToggleBtn
                    $active={filtersExpanded}
                    onClick={() => setFiltersExpanded(!filtersExpanded)}
                    aria-label="Filtrar por estado"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="4" y1="6" x2="20" y2="6" />
                      <line x1="8" y1="12" x2="16" y2="12" />
                      <line x1="11" y1="18" x2="13" y2="18" />
                    </svg>
                    {selectedStatus && <FilterActiveDot />}
                  </FilterToggleBtn>
                </FilterActions>
              </FilterRow1>

              {filtersExpanded && (
                <FilterRow2>
                  <PillsScroll>
                    <Pill $active={selectedStatus === null} onClick={() => onSelectStatus(null)}>
                      Todos
                    </Pill>
                    {allStatuses.map((s) => (
                      <Pill
                        key={s.label}
                        $active={selectedStatus === s.label}
                        $color={s.color}
                        onClick={() => onSelectStatus(selectedStatus === s.label ? null : s.label)}
                      >
                        <PillDot $color={s.color} />
                        {s.label}
                      </Pill>
                    ))}
                  </PillsScroll>
                </FilterRow2>
              )}
            </FilterInner>
          </FilterBar>
        )}
      </Wrapper>

      {sidebarOpen && (
        <SidebarBackdrop $open={sidebarOpen} onClick={() => setSidebarOpen(false)}>
          <Sidebar $open={sidebarOpen} onClick={(e) => e.stopPropagation()}>
            <SidebarHeader>
              <SidebarLogo>Taskly</SidebarLogo>
              <CloseBtn onClick={() => setSidebarOpen(false)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </CloseBtn>
            </SidebarHeader>
            <SidebarUserCard>
              <SidebarAvatar>{initials}</SidebarAvatar>
              <SidebarUserInfo>
                <SidebarUserName>{initials}</SidebarUserName>
                <SidebarUserEmail>{user?.email}</SidebarUserEmail>
              </SidebarUserInfo>
            </SidebarUserCard>
            <SidebarDivider />
            <SidebarNav>
              <SidebarItem $active>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="7" height="7" />
                  <rect x="14" y="3" width="7" height="7" />
                  <rect x="14" y="14" width="7" height="7" />
                  <rect x="3" y="14" width="7" height="7" />
                </svg>
                Tableros
                {totalBoards > 0 && <SidebarBadge>{totalBoards}</SidebarBadge>}
              </SidebarItem>
              <SidebarItem>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                Mi perfil
              </SidebarItem>
              <SidebarItem>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14" />
                </svg>
                Configuración
              </SidebarItem>
            </SidebarNav>
            <SidebarFooter>
              <SidebarItem $danger onClick={handleLogout}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                Cerrar sesión
              </SidebarItem>
            </SidebarFooter>
          </Sidebar>
        </SidebarBackdrop>
      )}
    </>
  );
};

const slideIn = keyframes`from { transform: translateX(-100%); } to { transform: translateX(0); }`;
const slideOut = keyframes`from { transform: translateX(0); } to { transform: translateX(-100%); }`;
const fadeIn = keyframes`from { opacity: 0; } to { opacity: 1; }`;
const fadeOut = keyframes`from { opacity: 1; } to { opacity: 0; }`;
// ── (keyframes defined above the components that use them) ──────────────────

const Wrapper = styled.header`
  background: #ffffff;
  border-bottom: 1px solid #f1f3f5;
  box-shadow: 0 1px 4px rgba(0,0,0,0.05);
  position: sticky;
  top: 0;
  z-index: 40;
`;

const TopBar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 50px;
  padding: 0 1rem;

  @media (min-width: 768px) { padding: 0 1.5rem; }
  @media (min-width: 1024px) { padding: 0 2rem; }
  @media (min-width: 1400px) { padding: 0 calc((100% - 1360px) / 2 + 2rem); }
`;

const LeftSection = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

const HamburgerBtn = styled.button`
  width: 34px; height: 34px;
  border-radius: 8px; border: none;
  background: transparent; color: #6b7280;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
  &:hover { background: #f3f4f6; color: #111827; }
`;

const Logo = styled.div`
  font-size: 1.25rem;
  font-weight: 800;
  color: #111827;
  letter-spacing: -0.5px;
  font-style: italic;
`;

const TopActions = styled.div`
  display: flex;
  align-items: center;
  gap: 2px;
`;

const IconBtn = styled.button<{ $hideOnMobile?: boolean }>`
  width: 34px; height: 34px;
  border-radius: 8px; border: none;
  background: transparent; color: #6b7280;
  display: ${({ $hideOnMobile }) => $hideOnMobile ? 'none' : 'flex'};
  align-items: center; justify-content: center;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
  &:hover { background: #f3f4f6; color: #111827; }
  @media (min-width: 640px) { display: flex; }
`;

const UserMenuWrapper = styled.div`
  position: relative;
  margin-left: 6px;
`;

const Avatar = styled.button`
  width: 34px; height: 34px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white; font-size: 12px; font-weight: 700;
  border: none; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: opacity 0.15s;
  &:hover { opacity: 0.9; }
`;

const UserDropdown = styled.div`
  position: absolute;
  top: 42px; right: 0;
  background: white;
  border: 1px solid #f1f3f5;
  border-radius: 12px;
  box-shadow: 0 4px 24px rgba(0,0,0,0.08);
  min-width: 220px;
  overflow: hidden;
  z-index: 50;
`;

const UserInfo = styled.div`
  padding: 12px 16px;
`;

const UserEmailText = styled.p`
  font-size: 13px; color: #6b7280; margin: 0;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
`;

const DropdownDivider = styled.div`
  height: 1px; background: #f8f9fa;
`;

const DropdownItem = styled.button`
  width: 100%; padding: 10px 16px;
  background: none; border: none;
  text-align: left; font-size: 13px;
  color: #ef4444; cursor: pointer;
  display: flex; align-items: center; gap: 10px;
  font-weight: 500;
  transition: background 0.1s;
  &:hover { background: #fef2f2; }
`;

const BoardBar = styled.div`
  display: flex;
  justify-content: center;
  padding: 0.5rem 1rem;
  border-bottom: 0.5px solid #f1f3f5;

  @media (min-width: 768px) { padding: 0.5rem 1.5rem; }
  @media (min-width: 1024px) { padding: 0.5rem 2rem; }
  @media (min-width: 1400px) {
    padding: 0.5rem calc((100% - 1360px) / 2 + 2rem);
  }
`;

const BoardBarInner = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  max-width: 1360px;
`;

const BoardMeta = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
`;

const Breadcrumb = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 1px;
`;

const BreadcrumbItem = styled.span`
  font-size: 11px;
  color: #adb5bd;
  font-weight: 400;
`;

const BreadcrumbSep = styled.span`
  font-size: 10px;
  color: #d1d5db;
`;

const BreadcrumbActive = styled.span`
  font-size: 11px;
  color: #6b7280;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 160px;
  @media (min-width: 640px) { max-width: 260px; }
`;

const TitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
`;

const BoardTitle = styled.h1`
  font-size: 1.2rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
  line-height: 1.15;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  @media (min-width: 768px) { font-size: 1.35rem; }
`;

const BoardCountBadge = styled.span`
  font-size: 11px;
  color: #6366f1;
  background: #eef2ff;
  padding: 2px 7px;
  border-radius: 9999px;
  font-weight: 600;
  white-space: nowrap;
  flex-shrink: 0;
  border: 1px solid #e0e7ff;
`;

const AddBoardBtn = styled.button`
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 0 1rem;
  height: 34px;
  background: #4f46e5;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 0.15s, transform 0.1s, box-shadow 0.15s;
  span { display: none; }
  @media (min-width: 480px) { span { display: inline; } }
  &:hover {
    background: #4338ca;
    box-shadow: 0 4px 12px rgba(79,70,229,0.25);
  }
  &:active { transform: scale(0.97); }
`;

const FilterBar = styled.div`
  display: flex;
  justify-content: center;
  padding: 0.45rem 1rem;
  border-top: 1px solid #f1f3f5;
  background: #f9fafb;

  @media (min-width: 768px) { padding: 0.45rem 1.5rem; }
  @media (min-width: 1024px) { padding: 0.45rem 2rem; }
  @media (min-width: 1400px) {
    padding: 0.45rem calc((100% - 1360px) / 2 + 2rem);
  }
`;

const FilterInner = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  max-width: 1360px;

  @media (min-width: 768px) {
    flex-direction: row;
    align-items: center;
    flex-wrap: nowrap;
    gap: 6px;
  }
`;

const FilterRow1 = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;

  @media (min-width: 768px) {
    width: auto;
    flex-shrink: 0;
  }
`;

const FilterRow2 = styled.div`
  display: flex;
  width: 100%;
  overflow: hidden;

  @media (min-width: 768px) {
    flex: 1;
    overflow: visible;
    width: auto;
  }
`;

const FilterActions = styled.div`
  display: flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
  margin-left: auto;

  @media (min-width: 768px) { margin-left: 0; }
`;

const SearchWrapper = styled.div`
  flex: 1;
  min-width: 0;
  max-width: 100%;

  & > div {
    width: 100%;
    max-width: 100%;
    min-width: 0;
  }

  @media (min-width: 768px) {
    flex: none;
    width: auto;

    & > div {
      width: auto;
      min-width: 120px;
      max-width: 200px;
    }
  }

  @media (min-width: 1024px) {
    & > div {
      min-width: 140px;
      max-width: 240px;
    }
  }
`;


const FavBtn = styled.button<{ $active: boolean }>`
  display: flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 10px;
  border-radius: 7px;
  border: 1px solid ${({ $active }) => $active ? '#fbbf24' : '#e5e7eb'};
  background: ${({ $active }) => $active ? '#fef9c3' : '#ffffff'};
  color: ${({ $active }) => $active ? '#92400e' : '#6b7280'};
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s;
  &:hover { border-color: #fbbf24; color: #92400e; }
`;

const FavLabel = styled.span`
  display: none;
  @media (min-width: 480px) { display: inline; }
`;

const FilterToggleBtn = styled.button<{ $active: boolean }>`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 7px;
  border: 1px solid ${({ $active }) => $active ? '#6366f1' : '#e5e7eb'};
  background: ${({ $active }) => $active ? '#eef2ff' : '#ffffff'};
  color: ${({ $active }) => $active ? '#4f46e5' : '#6b7280'};
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.15s;
  &:hover { border-color: #6366f1; color: #4f46e5; background: #eef2ff; }

  @media (min-width: 768px) { display: none; }
`;

const FilterActiveDot = styled.div`
  position: absolute;
  top: 4px;
  right: 4px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #6366f1;
  border: 1.5px solid #eef2ff;
`;

const PillsScroll = styled.div`
  display: flex;
  gap: 4px;
  align-items: center;
  overflow-x: auto;
  flex-wrap: nowrap;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  padding-bottom: 2px;
  scroll-snap-type: x mandatory;
  &::-webkit-scrollbar { display: none; }

  @media (min-width: 768px) {
    flex-wrap: wrap;
    overflow-x: visible;
    padding-bottom: 0;
    scroll-snap-type: none;
  }
`;

const Pill = styled.button<{ $active: boolean; $color?: string }>`
  display: flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 10px;
  border-radius: 9999px;
  border: 1px solid ${({ $active, $color }) =>
    $active ? ($color || '#6366f1') : '#e5e7eb'};
  background: ${({ $active, $color }) =>
    $active ? ($color ? `${$color}18` : '#eef2ff') : '#ffffff'};
  color: ${({ $active, $color }) =>
    $active ? ($color || '#4f46e5') : '#6b7280'};
  font-size: 11px;
  font-weight: ${({ $active }) => $active ? '600' : '400'};
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  scroll-snap-align: start;
  transition: all 0.15s;
  &:hover {
    border-color: ${({ $color }) => $color || '#6366f1'};
    color: ${({ $color }) => $color || '#4f46e5'};
    background: ${({ $color }) => $color ? `${$color}12` : '#eef2ff'};
  }
`;

const PillDot = styled.span<{ $color: string }>`
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: ${({ $color }) => $color};
  flex-shrink: 0;
`;



const SidebarBackdrop = styled.div<{ $open: boolean }>`
  position: fixed; inset: 0;
  background: rgba(0,0,0,0.4);
  z-index: 200; display: flex;
  backdrop-filter: blur(2px);
  animation: ${({ $open }) => $open ? css`${fadeIn} 0.2s ease forwards` : css`${fadeOut} 0.2s ease forwards`};
`;

const Sidebar = styled.div<{ $open: boolean }>`
  width: 270px; max-width: 85vw; height: 100%;
  background: #ffffff;
  box-shadow: 4px 0 32px rgba(0,0,0,0.1);
  display: flex; flex-direction: column;
  animation: ${({ $open }) => $open ? css`${slideIn} 0.25s cubic-bezier(0.32,0.72,0,1) forwards` : css`${slideOut} 0.25s cubic-bezier(0.32,0.72,0,1) forwards`};
`;

const SidebarHeader = styled.div`
  display: flex; justify-content: space-between; align-items: center;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid #f8f9fa;
`;

const SidebarLogo = styled.div`
  font-size: 1.2rem; font-weight: 800; color: #111827;
  letter-spacing: -0.5px; font-style: italic;
`;

const CloseBtn = styled.button`
  width: 30px; height: 30px; border: none;
  background: transparent; border-radius: 6px;
  color: #9ca3af; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: background 0.1s, color 0.1s;
  &:hover { background: #f3f4f6; color: #374151; }
`;

const SidebarUserCard = styled.div`
  display: flex; align-items: center; gap: 12px;
  padding: 0.75rem 1rem;
  margin: 0.5rem 0.75rem;
  background: #f9fafb;
  border-radius: 10px;
`;

const SidebarAvatar = styled.div`
  width: 38px; height: 38px; border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white; font-size: 13px; font-weight: 700;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
`;

const SidebarUserInfo = styled.div`min-width: 0;`;

const SidebarUserName = styled.p`
  font-size: 13px; font-weight: 600; color: #111827; margin: 0;
`;

const SidebarUserEmail = styled.p`
  font-size: 11px; color: #9ca3af; margin: 0;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
`;

const SidebarDivider = styled.div`
  height: 1px; background: #f8f9fa; margin: 0 1.25rem;
`;

const SidebarNav = styled.nav`
  flex: 1; padding: 0.5rem 0.75rem; overflow-y: auto;
`;

const SidebarItem = styled.button<{ $active?: boolean; $danger?: boolean }>`
  width: 100%;
  display: flex; align-items: center; gap: 10px;
  padding: 9px 12px;
  background: ${({ $active }) => $active ? '#ede9fe' : 'transparent'};
  color: ${({ $danger, $active }) => $danger ? '#ef4444' : $active ? '#4f46e5' : '#374151'};
  border: none; border-radius: 8px;
  font-size: 13px; font-weight: ${({ $active }) => $active ? '600' : '400'};
  text-align: left; cursor: pointer;
  transition: background 0.1s, color 0.1s;
  &:hover {
    background: ${({ $danger }) => $danger ? '#fef2f2' : '#f8f9fa'};
  }
`;

const SidebarBadge = styled.span`
  margin-left: auto; font-size: 11px;
  background: #ede9fe; color: #4f46e5;
  padding: 2px 6px; border-radius: 9999px; font-weight: 600;
`;

const SidebarFooter = styled.div`
  border-top: 1px solid #f8f9fa; padding: 0.5rem 0.75rem;
`;

export default Header;
