import React from 'react';
import styled from 'styled-components';

const Header = ({ boardTitle, onAddColumn }) => {
  return (
    <HeaderContainer>
      <div className="breadcrumb">
        Mi empresa &gt; Tablero de diseño
      </div>
      <h1>{boardTitle || 'Tareas UX/UI'}</h1>
      <div className="header-actions">
        {/* In a real app, these would be actual icons */}
        <span className="header-icon" role="img" aria-label="search">🔍</span>
        <span className="header-icon" role="img" aria-label="messages">💬</span>
        <span className="header-icon" role="img" aria-label="notifications">🔔</span>
        <span className="header-avatar" role="img" aria-label="user avatar">👤</span>
        <button onClick={onAddColumn}>+ Nuevo tablero</button>
      </div>
    </HeaderContainer>
  );
};

const HeaderContainer = styled.header`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem 2rem; /* 24px 32px */
  background: #ffffff;
  border-bottom: 1px solid #e5e7eb;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.02);

  .breadcrumb {
    font-size: 0.875rem; /* 14px */
    color: #6b7280;
    font-weight: 500;
  }

  h1 {
    margin: 0;
    font-size: 2rem; /* 32px */
    font-weight: 700; /* bold */
    color: #1f2937;
    line-height: 1.2;
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 1rem; /* 16px */
  }

  .header-icon,
  .header-avatar {
    font-size: 1.25rem; /* 20px */
    color: #6b7280;
    cursor: pointer;
    transition: all 0.2s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2.5rem; /* 40px */
    height: 2.5rem; /* 40px */
    border-radius: 0.5rem; /* 8px */
  }

  .header-icon:hover,
  .header-avatar:hover {
    color: #374151;
    background: #f3f4f6;
    transform: scale(1.05);
  }

  button {
    padding: 0.5rem 1rem; /* 8px 16px */
    font-size: 0.875rem; /* 14px */
    font-weight: 600; /* semi-bold */
    background: #3b82f6;
    color: #ffffff;
    border: none;
    border-radius: 0.5rem; /* 8px */
    cursor: pointer;
    transition: all 0.2s ease;
    position: relative;
    overflow: hidden;

    &:hover {
      background: #2563eb;
      transform: translateY(-2px);
      box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.3), 0 2px 4px -1px rgba(37, 99, 235, 0.15);
    }

    &:active {
      transform: translateY(0);
      box-shadow: 0 2px 4px -1px rgba(37, 99, 235, 0.2);
    }

    &::after {
      content: '';
      position: absolute;
      top: 50%;
      left: 50%;
      width: 0;
      height: 0;
      background: rgba(255, 255, 255, 0.2);
      border-radius: 50%;
      transform: translate(-50%, -50%);
      transition: width 0.3s ease, height 0.3s ease;
    }

    &:active::after {
      width: 200px;
      height: 200px;
    }
  }

  /* Responsive adjustments */
  @media (max-width: 640px) {
    flex-direction: column;
    align-items: flex-start;
    gap: 1.5rem; /* 24px */

    .breadcrumb {
      align-self: start;
    }

    .header-actions {
      justify-content: flex-end;
      width: 100%;
    }
  }
`;

export default Header;