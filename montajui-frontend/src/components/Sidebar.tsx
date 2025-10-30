import React, { useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../apiConfig";
import { useAuth } from "../context/AuthContext";
import "./NodeEditor.css";

interface SidebarProps {
  onAddNode: () => void;
  onAddGroupNode: () => void;
  onExportXML: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ onAddNode, onAddGroupNode, onExportXML }) => {
  const { projectId } = useParams<{ projectId: string }>();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !projectId) {
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      await axios.post(
        `${API_BASE_URL}/api/import/msproject/${projectId}`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      alert("XML başarıyla içe aktarıldı! Sayfa yenilenecek.");
      window.location.reload();
    } catch (err) {
      console.error("XML import hatası:", err);
      alert("XML içe aktarılırken bir hata oluştu.");
    }

    event.target.value = "";
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside className="sidebar">
      <h3>Araçlar</h3>
      <button onClick={onAddNode}>Görev (Node) Ekle</button>
      <button onClick={onAddGroupNode}>Grup (Node) Ekle</button>

      <hr />

      <h3>Veri Aktarımı</h3>
      <button onClick={handleImportClick}>MS Project (XML) İçe Aktar</button>
      <button onClick={onExportXML}>MS Project (XML) Dışa Aktar</button>

      {user?.rol === "Admin" && (
        <>
          <hr />
          <h3>Yönetim</h3>
          <Link to="/admin" className="sidebar-link-button">
            Admin Paneli
          </Link>
        </>
      )}

      <hr />
      <h3>Hesap</h3>
      {user && (
        <div className="sidebar-user-info">
          Giriş yapıldı: <strong>{user.kullaniciAdi}</strong> ({user.rol})
        </div>
      )}
      <button onClick={handleLogout} className="sidebar-logout-btn">
        Çıkış Yap
      </button>

      <input
        type="file"
        ref={fileInputRef}
        style={{ display: "none" }}
        accept=".xml"
        onChange={handleFileSelected}
      />
    </aside>
  );
};

export default Sidebar;
