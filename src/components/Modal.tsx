import React, { useRef, useEffect } from 'react';
import styled from 'styled-components';

const Modal = ({ title, message, onConfirm, onCancel, confirmText = 'Confirmar', cancelText = 'Cancelar' }) => {
  const modalRef = useRef(null);

  // Close modal when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (modalRef.current && !modalRef.current.contains(event.target)) {
        onCancel();
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onCancel]);

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal-content" ref={modalRef} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button className="modal-close-btn" onClick={onCancel}>
            ×
          </button>
        </div>
        <div className="modal-body">
          <p className="modal-message">{message}</p>
        </div>
        <div className="modal-footer">
          <button className="cancel-btn" onClick={onCancel}>
            {cancelText}
          </button>
          <button className="confirm-btn" onClick={onConfirm}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

// Styled Components
const ModalBackdrop = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
`;

const ModalContent = styled.div`
  background: white;
  border-radius: 1rem; /* 16px */
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  width: 90%;
  max-width: 28rem; /* 448px */
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: modalFadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  border: 1px solid #e5e7eb;

  @keyframes modalFadeIn {
    from {
      opacity: 0;
      transform: translateY(-10px) scale(0.98);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 2rem 2.5rem;
  border-bottom: 1px solid #f3f4f6;

  h2 {
    margin: 0;
    font-size: 1.5rem; /* 24px */
    font-weight: 600; /* semi-bold */
    color: #111827; /* gray-900 */
    line-height: 1.3;
  }

  .modal-close-btn {
    background: transparent;
    border: none;
    font-size: 1.5rem;
    line-height: 1;
    color: #9ca3af; /* gray-400 */
    cursor: pointer;
    padding: 0.5rem;
    border-radius: 9999px; /* circle */
    width: 2.5rem; /* 40px */
    height: 2.5rem; /* 40px */
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;

    &:hover {
      background: #f9fafb; /* gray-50 */
      color: #111827; /* gray-900 */
      transform: rotate(90deg);
    }
  }
`;

const ModalBody = styled.div`
  padding: 2rem 2.5rem;
  flex: 1;

  .modal-message {
    margin: 0 0 1.5rem 0;
    color: #4b5563; /* gray-500 */
    line-height: 1.7;
    font-size: 1rem; /* 16px */
    font-weight: 400;
  }
`;

const ModalFooter = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 1rem; /* 16px */
  padding: 1.5rem 2.5rem;
  border-top: 1px solid #f3f4f6;

  .cancel-btn,
  .confirm-btn {
    padding: 0.75rem 1.5rem; /* 12px 24px */
    border: none;
    border-radius: 0.5rem; /* 8px */
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s ease;
    font-size: 0.875rem; /* 14px */
    position: relative;
    overflow: hidden;
    font-family: inherit;
  }

  .cancel-btn {
    background: transparent;
    color: #6b7280; /* gray-500 */
    border: 1px solid #d1d5db; /* gray-300 */

    &:hover {
      background: #f3f4f6; /* gray-100 */
      color: #111827; /* gray-900 */
      transform: translateY(-2px);
    }

    &:active {
      transform: translateY(0);
    }
  }

  .confirm-btn {
    background: #3b82f6; /* blue-500 */
    color: #ffffff;
    box-shadow: 0 4px 6px -1px rgba(59, 130, 246, 0.1);

    &:hover {
      background: #2563eb; /* blue-600 */
      transform: translateY(-2px);
      box-shadow: 0 4px 8px -2px rgba(59, 130, 246, 0.15);
    }

    &:active {
      transform: translateY(0);
    }
  }

  @media (max-width: 480px) {
    flex-direction: column-reverse;
    gap: 0.75rem; /* 12px */

    .cancel-btn,
    .confirm-btn {
      width: 100%;
      justify-content: center;
      padding: 1rem;
    }
  }
`;


export default Modal;