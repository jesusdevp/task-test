'use client';

import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { useAppSelector, useAppDispatch } from '@/hooks/store';
import { clearBoardError } from '@/store/slices/boardSlice';

interface NewBoardModalProps {
  onConfirm: (title: string) => void;
  onCancel: () => void;
}

const NewBoardModal = ({ onConfirm, onCancel }: NewBoardModalProps) => {
  const [title, setTitle] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const dispatch = useAppDispatch();
  const boardError = useAppSelector((state) => state.board.error);

  useEffect(() => {
    if (boardError) {
      setLocalError(boardError);
      dispatch(clearBoardError());
    }
  }, [boardError, dispatch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setLocalError(null);
    onConfirm(title.trim());
  };

  return (
    <Backdrop onClick={onCancel}>
      <ModalBox onClick={(e) => e.stopPropagation()}>
        <ModalHeader>
          <h2>Nuevo tablero</h2>
          <CloseBtn onClick={onCancel}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </CloseBtn>
        </ModalHeader>
        <ModalBody>
          <form onSubmit={handleSubmit}>
            <Label>Nombre del tablero</Label>
            <Input
              type="text"
              value={title}
              onChange={(e) => { setTitle(e.target.value); setLocalError(null); }}
              placeholder="Ej. Tareas de marketing"
              autoFocus
            />
            {localError && <ErrorMsg>{localError}</ErrorMsg>}
            <ModalFooter>
              <CancelBtn type="button" onClick={onCancel}>Cancelar</CancelBtn>
              <ConfirmBtn type="submit" disabled={!title.trim()}>Crear tablero</ConfirmBtn>
            </ModalFooter>
          </form>
        </ModalBody>
      </ModalBox>
    </Backdrop>
  );
};

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
`;

const ModalBox = styled.div`
  background: #ffffff;
  border-radius: 16px;
  width: 90%;
  max-width: 440px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
  overflow: hidden;
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.25rem 1.5rem;
  border-bottom: 0.5px solid #f3f4f6;

  h2 {
    margin: 0;
    font-size: 17px;
    font-weight: 700;
    color: #111827;
  }
`;

const CloseBtn = styled.button`
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  border-radius: 6px;
  color: #9ca3af;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  &:hover {
    background: #f3f4f6;
    color: #374151;
  }
`;

const ModalBody = styled.div`
  padding: 1.25rem 1.5rem;
`;

const Label = styled.label`
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #374151;
  margin-bottom: 6px;
`;

const Input = styled.input`
  width: 100%;
  padding: 10px 14px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  box-sizing: border-box;
  color: #111827;
  background: #fafafa;
  transition: border-color 0.15s ease, background 0.15s ease;
  &::placeholder { color: #b0b7c3; font-weight: 400; }
  &:focus {
    border-color: #2563eb;
    background: #ffffff;
    box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.08);
  }
`;

const ErrorMsg = styled.p`
  font-size: 12px;
  color: #ef4444;
  margin: 4px 0 0;
  font-weight: 500;
`;

const ModalFooter = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 1.25rem;
`;

const CancelBtn = styled.button`
  padding: 8px 16px;
  background: transparent;
  color: #6b7280;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;

  &:hover {
    background: #f9fafb;
  }
`;

const ConfirmBtn = styled.button`
  padding: 8px 20px;
  background: #2563eb;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;

  &:disabled {
    background: #9ca3af;
    cursor: not-allowed;
  }

  &:hover:not(:disabled) {
    background: #1d4ed8;
  }
`;

export default NewBoardModal;
