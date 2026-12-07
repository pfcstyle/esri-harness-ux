import { useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { Icon } from "./Icon";
import { Button } from "./Controls";

export function Modal({
  title,
  onClose,
  children,
  onSubmit,
  submitLabel,
  error,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  submitLabel?: string;
  error?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  const content = (
    <>
      <div className="modal-heading">
        <h2>{title}</h2>
        <Button variant="icon-button" aria-label="关闭对话框" onClick={onClose}>
          <Icon name="x" />
        </Button>
      </div>
      {onSubmit ? (
        <form onSubmit={onSubmit}>
          {children}
          {error && (
            <p className="inline-error" role="alert">
              {error}
            </p>
          )}
          <div className="modal-actions">
            <Button onClick={onClose}>取消</Button>
            <button className="btn primary" type="submit">
              {submitLabel || "保存"}
            </button>
          </div>
        </form>
      ) : (
        children
      )}
    </>
  );

  return (
    <dialog
      className="app-dialog"
      ref={dialogRef}
      onClose={() => onCloseRef.current()}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {content}
    </dialog>
  );
}
