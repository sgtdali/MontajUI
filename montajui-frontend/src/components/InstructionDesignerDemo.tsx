import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './InstructionDesignerDemo.css';

type BlockType = 'text' | 'checkbox' | 'image';

type DesignerBlock = {
  id: string;
  type: BlockType;
  row: number;
  col: number;
  width: number;
  height: number;
  text?: string;
  label?: string;
  checked?: boolean;
  imageData?: string;
};

type FormState = {
  type: BlockType;
  text: string;
  label: string;
  checked: boolean;
  row: number;
  col: number;
  width: number;
  height: number;
  imageFile?: File | null;
};

const defaultFormState: FormState = {
  type: 'text',
  text: '',
  label: '',
  checked: false,
  row: 1,
  col: 1,
  width: 3,
  height: 1,
  imageFile: null,
};

const GRID_COLUMNS = 6;
const GRID_ROWS = 8;

const InstructionDesignerDemo: React.FC = () => {
  const navigate = useNavigate();
  const [formState, setFormState] = useState<FormState>(defaultFormState);
  const [blocks, setBlocks] = useState<DesignerBlock[]>([]);
  const [showGridLines, setShowGridLines] = useState(true);
  const [showJSON, setShowJSON] = useState(false);

  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.target;
    setFormState((prev) => ({
      ...prev,
      [name]:
        name === 'row' ||
        name === 'col' ||
        name === 'width' ||
        name === 'height'
          ? Number(value)
          : name === 'checked'
            ? (event.target as HTMLInputElement).checked
            : value,
    }));
  };

  const handleTypeChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const newType = event.target.value as BlockType;
    setFormState((prev) => ({
      ...prev,
      type: newType,
    }));
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      setFormState((prev) => ({ ...prev, imageFile: null }));
      return;
    }
    setFormState((prev) => ({ ...prev, imageFile: file }));
  };

  const resetForm = () => {
    setFormState(defaultFormState);
  };

  const handleAddBlock = async (event: React.FormEvent) => {
    event.preventDefault();

    const { row, col, width, height, type } = formState;

    if (row < 1 || col < 1 || width < 1 || height < 1) {
      return;
    }
    if (col + width - 1 > GRID_COLUMNS || row + height - 1 > GRID_ROWS) {
      return;
    }

    let imageData = '';
    if (type === 'image' && formState.imageFile) {
      imageData = await fileToDataUrl(formState.imageFile);
    }

    const newBlock: DesignerBlock = {
      id: crypto.randomUUID(),
      type,
      row,
      col,
      width,
      height,
      text: formState.text,
      label: formState.label,
      checked: formState.checked,
      imageData,
    };

    setBlocks((prev) => [...prev, newBlock]);
    resetForm();
  };

  const handleRemoveBlock = (id: string) => {
    setBlocks((prev) => prev.filter((block) => block.id !== id));
  };

  const handleCheckboxToggle = (id: string) => {
    setBlocks((prev) =>
      prev.map((block) =>
        block.id === id ? { ...block, checked: !block.checked } : block,
      ),
    );
  };

  const serializedLayout = useMemo(
    () =>
      JSON.stringify(
        blocks.map((block) => ({
          type: block.type,
          position: {
            row: block.row,
            col: block.col,
            width: block.width,
            height: block.height,
          },
          text: block.text,
          label: block.label,
          checked: block.checked,
          imageData: block.imageData,
        })),
        null,
        2,
      ),
    [blocks],
  );

  return (
    <div className="designer-page">
      <header className="designer-header">
        <div>
          <p className="designer-eyebrow">Demo</p>
          <h1>Talimat Tasarim Arayuzu (HTML tabanli prototip)</h1>
          <p>
            Bu demo, talimat dokumanlarindaki bloklari JSON tabanli bir modelle nasil
            konumlandirabilecegimizi gosterir. Sag tarafta A4 oranimiza yakin bir onizleme,
            solda ise blok ekleme kontrolleri bulunuyor.
          </p>
        </div>
        <button
          type="button"
          className="designer-secondary-button"
          onClick={() => navigate('/home')}
        >
          Ana Navigasyona Don
        </button>
      </header>

      <div className="designer-body">
        <section className="designer-controls">
          <form className="designer-form" onSubmit={handleAddBlock}>
            <div className="designer-form-group">
              <label htmlFor="type">Blok Tipi</label>
              <select id="type" name="type" value={formState.type} onChange={handleTypeChange}>
                <option value="text">Metin</option>
                <option value="checkbox">Check box</option>
                <option value="image">Resim</option>
              </select>
            </div>

            {formState.type === 'text' && (
              <div className="designer-form-group">
                <label htmlFor="text">Metin</label>
                <textarea
                  id="text"
                  name="text"
                  rows={3}
                  value={formState.text}
                  onChange={handleInputChange}
                  placeholder="Madde metni, paragraf, aciklama..."
                />
              </div>
            )}

            {formState.type === 'checkbox' && (
              <>
                <div className="designer-form-group">
                  <label htmlFor="label">Checkbox Etiketi</label>
                  <input
                    id="label"
                    name="label"
                    type="text"
                    value={formState.label}
                    onChange={handleInputChange}
                    placeholder="Kontrol adi"
                  />
                </div>
                <div className="designer-form-group inline">
                  <input
                    id="checked"
                    name="checked"
                    type="checkbox"
                    checked={formState.checked}
                    onChange={handleInputChange}
                  />
                  <label htmlFor="checked">Varsayilan olarak isaretli</label>
                </div>
              </>
            )}

            {formState.type === 'image' && (
              <div className="designer-form-group">
                <label htmlFor="imageFile">Resim Yuke</label>
                <input
                  id="imageFile"
                  name="imageFile"
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                />
              </div>
            )}

            <div className="designer-grid-controls">
              <div>
                <label htmlFor="row">Satir (1-{GRID_ROWS})</label>
                <input
                  id="row"
                  name="row"
                  type="number"
                  min={1}
                  max={GRID_ROWS}
                  value={formState.row}
                  onChange={handleInputChange}
                />
              </div>
              <div>
                <label htmlFor="col">Sutun (1-{GRID_COLUMNS})</label>
                <input
                  id="col"
                  name="col"
                  type="number"
                  min={1}
                  max={GRID_COLUMNS}
                  value={formState.col}
                  onChange={handleInputChange}
                />
              </div>
              <div>
                <label htmlFor="width">Genislik</label>
                <input
                  id="width"
                  name="width"
                  type="number"
                  min={1}
                  max={GRID_COLUMNS}
                  value={formState.width}
                  onChange={handleInputChange}
                />
              </div>
              <div>
                <label htmlFor="height">Yukseklik</label>
                <input
                  id="height"
                  name="height"
                  type="number"
                  min={1}
                  max={GRID_ROWS}
                  value={formState.height}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <button type="submit" className="designer-primary-button">
              Blok Ekle
            </button>
          </form>

          <div className="designer-toggle-row">
            <button
              type="button"
              className="designer-ghost-button"
              onClick={() => setShowGridLines((prev) => !prev)}
            >
              {showGridLines ? 'Gridi Gizle' : 'Gridi Goster'}
            </button>
            <button
              type="button"
              className="designer-ghost-button"
              onClick={() => setShowJSON((prev) => !prev)}
            >
              {showJSON ? 'JSON gizle' : 'JSON goster'}
            </button>
          </div>

          <div className="designer-block-list">
            <h3>Eklenen Bloklar</h3>
            {blocks.length === 0 ? (
              <p className="designer-empty">Henüz blok eklenmedi.</p>
            ) : (
              <ul>
                {blocks.map((block) => (
                  <li key={block.id}>
                    <div>
                      <span className={`pill pill-${block.type}`}>{block.type}</span>
                      <span>
                        Satir {block.row}, Sutun {block.col} (span {block.width}x{block.height})
                      </span>
                    </div>
                    <button
                      type="button"
                      className="designer-remove-button"
                      onClick={() => handleRemoveBlock(block.id)}
                    >
                      Sil
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {showJSON && (
            <div className="designer-json">
              <div className="designer-json-header">
                <h3>JSON Model</h3>
                <button
                  type="button"
                  className="designer-ghost-button"
                  onClick={() => navigator.clipboard.writeText(serializedLayout)}
                >
                  Kopyala
                </button>
              </div>
              <pre>{serializedLayout}</pre>
            </div>
          )}
        </section>

        <section className="designer-preview">
          <div className="designer-page-frame">
            <div
              className={`designer-page ${showGridLines ? 'with-grid' : ''}`}
              style={{
                gridTemplateColumns: `repeat(${GRID_COLUMNS}, 1fr)`,
                gridTemplateRows: `repeat(${GRID_ROWS}, 1fr)`,
              }}
            >
              {blocks.map((block) => (
                <div
                  key={block.id}
                  className={`designer-block block-${block.type}`}
                  style={{
                    gridColumn: `${block.col} / span ${block.width}`,
                    gridRow: `${block.row} / span ${block.height}`,
                  }}
                >
                  {block.type === 'text' && (
                    <p>{block.text || 'Lorem ipsum dolor sit amet...'}</p>
                  )}
                  {block.type === 'checkbox' && (
                    <label className="designer-checkbox">
                      <input
                        type="checkbox"
                        checked={!!block.checked}
                        onChange={() => handleCheckboxToggle(block.id)}
                      />
                      <span>{block.label || 'Kontrol etiketi'}</span>
                    </label>
                  )}
                  {block.type === 'image' && block.imageData && (
                    <img src={block.imageData} alt="Talimat blok" />
                  )}
                  {block.type === 'image' && !block.imageData && (
                    <span className="designer-placeholder">Resim yukle</span>
                  )}
                </div>
              ))}
            </div>
          </div>
          <p className="designer-preview-hint">
            Bu alan PDF/Word cikti icin temel HTML temelidir. Grid hatlari sadece yerlesimi
            gormek icin acik tutulabilir. Her blok, JSON modelindeki satir/sutun bilgisi
            ile konumlandiriliyor.
          </p>
        </section>
      </div>
    </div>
  );
};

const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export default InstructionDesignerDemo;
