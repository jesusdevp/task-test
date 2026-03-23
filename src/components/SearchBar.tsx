'use client';

import { useState } from 'react';
import styled from 'styled-components';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export const SearchBar = ({ value, onChange, placeholder = 'Buscar...' }: SearchBarProps) => {
  const [focused, setFocused] = useState(false);

  return (
    <SearchContainer $focused={focused} $hasValue={!!value}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
      <Input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
      />
      {value && (
        <ClearButton onClick={() => onChange('')} aria-label="Limpiar">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </ClearButton>
      )}
    </SearchContainer>
  );
};

const SearchContainer = styled.div<{ $focused: boolean; $hasValue: boolean }>`
  display: flex;
  align-items: center;
  gap: 6px;
  background: #ffffff;
  border: 1px solid ${({ $focused }) => $focused ? '#6366f1' : '#e5e7eb'};
  border-radius: 7px;
  padding: 0 10px;
  height: 26px;
  min-width: 100px;
  max-width: 160px;
  flex-shrink: 0;
  transition: border-color 0.15s, box-shadow 0.15s, max-width 0.2s ease;
  box-shadow: ${({ $focused }) => $focused ? '0 0 0 3px rgba(99,102,241,0.08)' : 'none'};

  ${({ $focused, $hasValue }) => ($focused || $hasValue) && `
    max-width: 220px;
  `}

  @media (min-width: 640px) {
    min-width: 140px;
    max-width: 200px;
    height: 28px;
  }
`;

const Input = styled.input`
  flex: 1;
  border: none;
  outline: none;
  font-size: 11px;
  color: #111827;
  background: transparent;
  min-width: 0;
  &::placeholder { color: #9ca3af; }

  @media (max-width: 100%) { font-size: 12px; }
`;

const ClearButton = styled.button`
  background: none;
  border: none;
  color: #9ca3af;
  cursor: pointer;
  padding: 0;
  display: flex;
  align-items: center;
  flex-shrink: 0;
  border-radius: 3px;
  transition: color 0.1s;
  &:hover { color: #6b7280; }
`;

export default SearchBar;
