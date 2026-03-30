import { assets, categories } from "../../assets/assets";
import { useContext, useState, useEffect } from "react";
import { AppContext } from "../../context/AppContext";
import toast from "react-hot-toast";
import { X, Plus, Download, Upload, FileSpreadsheet, Info } from "lucide-react";
import * as XLSX from "xlsx";

const AddProduct = () => {
  const { axios, categories: contextCategories, fetchProducts } = useContext(AppContext);
  const [activeTab, setActiveTab] = useState("manual"); // "manual" or "bulk"
  const [loading, setLoading] = useState(false);
  const [bulkFile, setBulkFile] = useState(null);
  const [files, setFiles] = useState([null]); // Start with one upload slot
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [offerPrice, setOfferPrice] = useState("");
  const [unit, setUnit] = useState("kg");
  const [stockQuantity, setStockQuantity] = useState(0);
  const [loading, setLoading] = useState(false);

  const handleFileChange = (index, fileList) => {
    if (!fileList || fileList.length === 0) return;

    const newFiles = Array.from(fileList);
    let updatedFiles = [...files];

    updatedFiles.splice(index, 1, ...newFiles);

    const validFiles = updatedFiles.filter(f => f !== null);
    setFiles([...validFiles, null]);
  };

  const removeFileSlot = (index) => {
    if (files.length <= 1) return;
    const updatedFiles = files.filter((_, i) => i !== index);
    setFiles(updatedFiles);
  };

  const handleSubmit = async (e) => {
    try {
      e.preventDefault();
      const formData = new FormData();
      formData.append("name", name);
      formData.append("description", description);
      formData.append("category", category);
      formData.append("price", price);
      formData.append("offerPrice", offerPrice);
      formData.append("unit", unit);
      formData.append("stockQuantity", stockQuantity);

      const validFiles = files.filter(f => f !== null);
      for (let i = 0; i < validFiles.length; i++) {
        formData.append("image", validFiles[i]);
      }

      setLoading(true);
      const { data } = await axios.post("/api/product/add-product", formData);
      if (data.success) {
        toast.success(data.message);
        fetchProducts();
        setName("");
        setDescription("");
        setCategory("");
        setPrice("");
        setOfferPrice("");
        setUnit("kg");
        setStockQuantity(0);
        setFiles([null]);
      }
      else toast.error(data.message);
    } catch (error) { toast.error(error.message); }
    finally { setLoading(false); }
  };

  const handleBulkUpload = async (e) => {
    e.preventDefault();
    if (!bulkFile) return toast.error("Please select an Excel file");

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("file", bulkFile);

      // We expect a binary blob if there are failed rows, or JSON if success
      const response = await axios.post("/api/product/bulk-upload", formData, {
        responseType: 'arraybuffer',
        headers: { 'Accept': 'application/json, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
      });

      const contentType = response.headers['content-type'];
      const successCount = response.headers['x-success-count'] || 0;
      const failedCount = response.headers['x-failed-count'] || 0;

      if (contentType && contentType.includes('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')) {
        // Handle failed rows (Excel download)
        const blob = new Blob([response.data], { type: contentType });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', 'failed_rows.xlsx');
        document.body.appendChild(link);
        link.click();
        link.remove();
        
        toast.error(`${successCount} products added, ${failedCount} rows failed. Incomplete data file downloaded.`);
        fetchProducts();
      } else {
        // Handle full success (JSON response)
        // Since responseType is 'arraybuffer', we need to parse it to JSON if it's not a sheet
        const text = new TextDecoder().decode(response.data);
        const data = JSON.parse(text);
        if (data.success) {
          toast.success(data.message);
          fetchProducts();
          setBulkFile(null);
        } else {
          toast.error(data.message || "Upload failed");
        }
      }
    } catch (error) {
      console.error("Bulk upload error:", error);
      toast.error("An error occurred during bulk upload");
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    const headers = [
      ["product_name", "product_description", "category", "price", "offer_price", "unit", "stock_quantity", "product_image"],
      ["Apple", "Fresh red apples", "Fruits", "100", "80", "per kg", "50", "https://example.com/apple.jpg"],
      ["Banana", "Yellow bananas", "Fruits", "60", "40", "per dozen", "100", ""]
    ];
    const ws = XLSX.utils.aoa_to_sheet(headers);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template");
    XLSX.writeFile(wb, "bulk_product_template.xlsx");
  };

  return (
    <div className="py-10 flex flex-col justify-between bg-white dark:bg-slate-950">
      <div className="md:px-10 px-4 mb-6">
        <div className="flex gap-4 border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setActiveTab("manual")}
            className={`pb-2 px-4 text-sm font-medium transition-colors relative ${activeTab === "manual" ? "text-indigo-500" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"}`}
          >
            Manual Add
            {activeTab === "manual" && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-500 rounded-full" />}
          </button>
          <button
            onClick={() => setActiveTab("bulk")}
            className={`pb-2 px-4 text-sm font-medium transition-colors relative ${activeTab === "bulk" ? "text-indigo-500" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"}`}
          >
            Bulk Upload
            {activeTab === "bulk" && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-500 rounded-full" />}
          </button>
        </div>
      </div>

      {activeTab === "manual" ? (
        <form onSubmit={handleSubmit} className="md:p-10 p-4 pt-0 space-y-5 max-w-lg">
          {/* ... existing manual form content ... */}
          <div>
            <p className="text-base font-medium text-slate-900 dark:text-white">Product Images</p>
            <div className="flex flex-wrap items-center gap-4 mt-3">
              {files.map((file, index) => (
                <div key={index} className="relative group">
                  <label htmlFor={`image${index}`} className="block">
                    <input onChange={(e) => handleFileChange(index, e.target.files)} accept="image/*" type="file" id={`image${index}`} hidden multiple />
                    <div className={`w-24 h-24 cursor-pointer rounded-xl border-2 border-dashed flex items-center justify-center overflow-hidden transition-all ${file ? 'border-indigo-500' : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400'}`}>
                      {file ? (
                        <img className="w-full h-full object-cover" src={URL.createObjectURL(file)} alt="Upload preview" />
                      ) : (
                        <div className="flex flex-col items-center text-slate-400">
                          <Plus size={20} />
                          <span className="text-[10px] mt-1 font-medium">Add</span>
                        </div>
                      )}
                    </div>
                  </label>
                  {file && (
                    <button
                      type="button"
                      onClick={() => removeFileSlot(index)}
                      className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <p className="text-[10px] text-slate-500 mt-2 italic">Upload one or more photos. The first slot will be the primary image.</p>
          </div>
          <div className="flex flex-col gap-1 max-w-md">
            <label className="text-base font-medium text-slate-900 dark:text-white" htmlFor="product-name">Product Name</label>
            <input id="product-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Type here" className="outline-none md:py-2.5 py-2 px-3 rounded border border-slate-500/40 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 dark:placeholder-slate-500" required />
          </div>
          <div className="flex flex-col gap-1 max-w-md">
            <label className="text-base font-medium text-slate-900 dark:text-white" htmlFor="product-description">Product Description</label>
            <textarea id="product-description" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className="outline-none md:py-2.5 py-2 px-3 rounded border border-slate-500/40 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 dark:placeholder-slate-500 resize-none" placeholder="Type here"></textarea>
          </div>
          <div className="w-full flex gap-4 max-w-md">
            <div className="flex-1 flex flex-col gap-1">
              <label className="text-base font-medium text-slate-900 dark:text-white" htmlFor="category">Category</label>
              <select id="category" value={category} onChange={(e) => setCategory(e.target.value)} className="outline-none md:py-2.5 py-2 px-3 rounded border border-slate-500/40 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100" required>
                <option value="">Select Category</option>
                {contextCategories.map((cat, idx) => (<option value={cat.text} key={cat._id || idx}>{cat.text}</option>))}
              </select>
            </div>
          </div>
          <div className="flex items-center gap-5 flex-wrap max-w-md">
            <div className="flex-1 flex flex-col gap-1 min-w-[120px]">
              <label className="text-base font-medium text-slate-900 dark:text-white" htmlFor="product-price">Price</label>
              <input id="product-price" type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0" className="outline-none md:py-2.5 py-2 px-3 rounded border border-slate-500/40 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 dark:placeholder-slate-500" required />
            </div>
            <div className="flex-1 flex flex-col gap-1 min-w-[120px]">
              <label className="text-base font-medium text-slate-900 dark:text-white" htmlFor="offer-price">Offer Price</label>
              <input id="offer-price" type="number" value={offerPrice} onChange={(e) => setOfferPrice(e.target.value)} placeholder="0" className="outline-none md:py-2.5 py-2 px-3 rounded border border-slate-500/40 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 dark:placeholder-slate-500" required />
            </div>
            <div className="flex-1 flex flex-col gap-1 min-w-[120px]">
              <label className="text-base font-medium text-slate-900 dark:text-white" htmlFor="unit">Unit</label>
              <select id="unit" value={unit} onChange={(e) => setUnit(e.target.value)} className="outline-none md:py-2.5 py-2 px-3 rounded border border-slate-500/40 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100" required>
                <option value="kg">Per kg</option>
                <option value="unit">Per unit</option>
                <option value="dozen">Per dozen</option>
                <option value="packet">Per packet</option>
                <option value="liter">Per liter</option>
                <option value="250g">Per 250g</option>
                <option value="500g">Per 500g</option>
              </select>
            </div>
          </div>
          <div className="flex flex-col gap-1 max-w-md">
            <label className="text-base font-medium text-slate-900 dark:text-white" htmlFor="stock-quantity">
              Stock Quantity
            </label>
            <input
              id="stock-quantity"
              type="number"
              min="0"
              value={stockQuantity}
              onChange={(e) => setStockQuantity(Math.max(0, parseInt(e.target.value) || 0))}
              placeholder="0"
              className="outline-none md:py-2.5 py-2 px-3 rounded border border-slate-500/40 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 dark:placeholder-slate-500 max-w-[160px]"
            />
            <p className="text-[10px] text-slate-400">How many units are currently in stock.</p>
          </div>
          <button className="px-8 py-2.5 bg-indigo-500 text-white font-medium rounded hover:bg-indigo-600 transition-colors">ADD</button>
        </form>
      ) : (
        <div className="md:p-10 p-4 pt-0 max-w-2xl">
          <div className="bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 rounded-xl p-6 mb-8">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-indigo-500 rounded-lg text-white mt-1">
                <Info size={20} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">Bulk Upload Instructions</h3>
                <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-2 list-disc ml-4">
                  <li>Download the Excel template using the button below.</li>
                  <li>Fill in the product details. <span className="font-semibold">Compulsory columns:</span> Name, Description, Category, Price, Offer Price, Unit, Stock Quantity.</li>
                  <li><span className="font-semibold">Categories:</span> Must match existing categories exactly.</li>
                  <li><span className="font-semibold">Units:</span> Use "per kg", "per unit", "per dozen", "per packet", "per liter", "per 250g", "per 500g".</li>
                  <li><span className="font-semibold">Images:</span> Provide direct image URLs. Comma-separated for multiple images.</li>
                  <li>Duplicates (by Name) will be skipped.</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="flex flex-col gap-4 p-6 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl items-center text-center">
              <div className="p-4 bg-slate-100 dark:bg-slate-900 rounded-full text-slate-400">
                <FileSpreadsheet size={32} />
              </div>
              <div>
                <p className="font-medium text-slate-900 dark:text-white">Download Template</p>
                <p className="text-xs text-slate-500 mt-1">Get the sample file to fill your data</p>
              </div>
              <button
                onClick={downloadTemplate}
                className="mt-2 w-full flex items-center justify-center gap-2 px-6 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <Download size={18} />
                Download Excel
              </button>
            </div>

            <div className="flex flex-col gap-4 p-6 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl items-center text-center">
              <div className="p-4 bg-indigo-50 dark:bg-indigo-950/30 rounded-full text-indigo-500">
                <Upload size={32} />
              </div>
              <div className="w-full">
                <p className="font-medium text-slate-900 dark:text-white">Upload File</p>
                <p className="text-xs text-slate-500 mt-1">Select your completed Excel file</p>
                
                <label className="mt-4 block w-full">
                  <input
                    type="file"
                    accept=".xlsx, .xls"
                    className="hidden"
                    onChange={(e) => setBulkFile(e.target.files[0])}
                  />
                  <div className={`cursor-pointer px-4 py-2 border rounded-lg text-sm truncate ${bulkFile ? 'border-indigo-500 bg-indigo-50/50 text-indigo-600' : 'border-slate-300 dark:border-slate-700 text-slate-500'}`}>
                    {bulkFile ? bulkFile.name : "Choose File"}
                  </div>
                </label>
              </div>
              
              <button
                disabled={!bulkFile || loading}
                onClick={handleBulkUpload}
                className={`w-full flex items-center justify-center gap-2 px-6 py-2.5 font-medium rounded-lg transition-all ${!bulkFile || loading ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed' : 'bg-indigo-500 text-white hover:bg-indigo-600 shadow-lg shadow-indigo-500/20'}`}
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Upload size={18} />
                    Upload & Add
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
<<<<<<< Updated upstream
        <div className="flex items-center gap-5 flex-wrap max-w-md">
          <div className="flex-1 flex flex-col gap-1 min-w-[120px]">
            <label className="text-base font-medium text-slate-900 dark:text-white" htmlFor="product-price">Price</label>
            <input id="product-price" type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0" className="outline-none md:py-2.5 py-2 px-3 rounded border border-slate-500/40 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 dark:placeholder-slate-500" required />
          </div>
          <div className="flex-1 flex flex-col gap-1 min-w-[120px]">
            <label className="text-base font-medium text-slate-900 dark:text-white" htmlFor="offer-price">Offer Price</label>
            <input id="offer-price" type="number" value={offerPrice} onChange={(e) => setOfferPrice(e.target.value)} placeholder="0" className="outline-none md:py-2.5 py-2 px-3 rounded border border-slate-500/40 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 dark:placeholder-slate-500" required />
          </div>
          <div className="flex-1 flex flex-col gap-1 min-w-[120px]">
            <label className="text-base font-medium text-slate-900 dark:text-white" htmlFor="unit">Unit</label>
            <select id="unit" value={unit} onChange={(e) => setUnit(e.target.value)} className="outline-none md:py-2.5 py-2 px-3 rounded border border-slate-500/40 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100" required>
              <option value="kg">kg</option>
              <option value="unit">unit</option>
              <option value="dozen">dozen</option>
              <option value="packet">packet</option>
              <option value="liter">liter</option>
              <option value="250g">250g</option>
              <option value="500g">500g</option>
            </select>
          </div>
        </div>
        <div className="flex flex-col gap-1 max-w-md">
          <label className="text-base font-medium text-slate-900 dark:text-white" htmlFor="stock-quantity">
            Stock Quantity
          </label>
          <input
            id="stock-quantity"
            type="number"
            min="0"
            value={stockQuantity}
            onChange={(e) => setStockQuantity(Math.max(0, parseInt(e.target.value) || 0))}
            placeholder="0"
            className="outline-none md:py-2.5 py-2 px-3 rounded border border-slate-500/40 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 dark:placeholder-slate-500 max-w-[160px]"
          />
          <p className="text-[10px] text-slate-400">How many units are currently in stock.</p>
        </div>
        <button
          disabled={loading}
          className="px-8 py-2.5 bg-indigo-500 text-white font-medium rounded hover:bg-indigo-600 transition-colors disabled:bg-slate-300 dark:disabled:bg-slate-700 flex items-center gap-2"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ADDING...
            </>
          ) : "ADD"}
        </button>
      </form>
=======
      )}
>>>>>>> Stashed changes
    </div>
  );
};
export default AddProduct;
