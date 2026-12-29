import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Users, UserPlus, Search, Eye, EyeOff, Edit, Trash2, X, Save, XCircle, Sparkles, Filter, Upload, Image, File, User, CreditCard, BookOpen, FileText, ExternalLink, ChevronLeft, ChevronDown, Building2, LayoutGrid, List } from 'lucide-react'
import { supabase } from '../lib/supabase'
import JoiningCompany from './JoiningCompany'

// Storage bucket name
const STORAGE_BUCKET = 'employee_documents'

const AVATAR_PALETTES = [
  'bg-emerald-600 text-white',
  'bg-sky-600 text-white',
  'bg-amber-600 text-white',
  'bg-rose-600 text-white',
  'bg-indigo-600 text-white',
  'bg-teal-600 text-white',
  'bg-violet-600 text-white',
  'bg-slate-800 text-white',
]

const getAvatarColor = (name = '') => {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length]
}

export default function EmployeeManagement() {
  const navigate = useNavigate()
  const [showJoiningShopModal, setShowJoiningShopModal] = useState(false)
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [showEditPanel, setShowEditPanel] = useState(false) // Changed from showEditModal
  const [editingEmployee, setEditingEmployee] = useState(null)
  const [selectedEmployee, setSelectedEmployee] = useState(null)
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [editFormData, setEditFormData] = useState({})
  const [joiningCompanies, setJoiningCompanies] = useState([])
  const [shopFilter, setShopFilter] = useState('')
  const [shopSearchInput, setShopSearchInput] = useState('')
  const [isShopDropdownOpen, setIsShopDropdownOpen] = useState(false)
  const shopDropdownRef = useRef(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [statusTab, setStatusTab] = useState('All')
  const [viewLayout, setViewLayout] = useState('table') // 'table' | 'cards'
  const [hoveredJoinIdx, setHoveredJoinIdx] = useState(null)
  const [showDashboardCards, setShowDashboardCards] = useState(true)


  // File preview states for add form
  const [filePreviews, setFilePreviews] = useState({
    aadharFront: null,
    aadharBack: null,
    candidatePhoto: null,
    panCard: null,
    bankPassbook: null,
    resume: null
  })

  // File preview states for edit panel
  const [editFilePreviews, setEditFilePreviews] = useState({
    aadharFront: null,
    aadharBack: null,
    candidatePhoto: null,
    panCard: null,
    bankPassbook: null,
    resume: null
  })

  const [formData, setFormData] = useState({
    employee_id: '',
    indent_no: '',
    name_as_per_aadhar: '',
    father_name: '',
    dob: '',
    gender: '',
    mobile_no: '',
    candidate_email: '',
    family_mobile_no: '',
    date_of_joining: '',
    joining_place: '',
    designation: '',
    salary: '',
    joining_company_name: '',
    mode_of_attendance: 'Biometric',
    status: 'Active',
    aadhar_no: '',
    current_account_no: '',
    ifsc_code: '',
    branch_name: '',
    payment_mode: 'Bank Transfer',
    beneficiary_name: '',
    aadharFront: null,
    aadharBack: null,
    candidatePhoto: null,
    panCard: null,
    bankPassbook: null,
    resume: null
  })

  // Sample data for auto-fill
  const sampleEmployees = [
    {
      name_as_per_aadhar: 'Rajesh Kumar',
      father_name: 'Suresh Kumar',
      dob: '1990-05-15',
      gender: 'Male',
      mobile_no: '9876543210',
      candidate_email: 'rajesh.kumar@example.com',
      family_mobile_no: '9876543211',
      date_of_joining: '2023-01-15',
      joining_place: 'Mumbai',
      designation: 'Senior Software Engineer',
      salary: '85000',
      joining_company_name: 'Tech Solutions Pvt Ltd',
      mode_of_attendance: 'Biometric',
      aadhar_no: '123456789012',
      current_account_no: 'ACC123456789',
      ifsc_code: 'SBIN0012345',
      branch_name: 'Andheri East',
      payment_mode: 'Bank Transfer'
    },
    {
      name_as_per_aadhar: 'Priya Sharma',
      father_name: 'Rajesh Sharma',
      dob: '1988-08-20',
      gender: 'Female',
      mobile_no: '9876543212',
      candidate_email: 'priya.sharma@example.com',
      family_mobile_no: '9876543213',
      date_of_joining: '2022-06-10',
      joining_place: 'Delhi',
      designation: 'HR Manager',
      salary: '75000',
      joining_company_name: 'HR Solutions Inc',
      mode_of_attendance: 'Biometric',
      aadhar_no: '234567890123',
      current_account_no: 'ACC234567890',
      ifsc_code: 'HDFC0012345',
      branch_name: 'Connaught Place',
      payment_mode: 'Bank Transfer'
    }
  ]

  let autoFillIndex = 0

  // Upload document to Supabase Storage
  const uploadDocument = async (employeeId, documentType, file) => {
    if (!file) return null

    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${documentType}/${employeeId}_${Date.now()}.${fileExt}`

      const { data, error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type
        })

      if (error) throw error

      const { data: urlData } = supabase.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(fileName)

      return urlData.publicUrl
    } catch (error) {
      console.error(`Error uploading ${documentType}:`, error)
      throw error
    }
  }

  // Upload all documents for an employee
  const uploadEmployeeDocuments = async (employeeId, files) => {
    const uploadedUrls = {}

    const documentMap = {
      aadharFront: 'aadhar_front',
      aadharBack: 'aadhar_back',
      candidatePhoto: 'candidate_photo',
      panCard: 'pan_card',
      bankPassbook: 'bank_passbook',
      resume: 'resume'
    }

    for (const [key, type] of Object.entries(documentMap)) {
      if (files[key] && files[key] instanceof window.File) {
        const url = await uploadDocument(employeeId, type, files[key])
        uploadedUrls[key] = url
      }
    }

    return uploadedUrls
  }

  // Fetch employees and companies from Supabase
  useEffect(() => {
    fetchEmployees()
    fetchJoiningCompanies()
  }, [])

  useEffect(() => {
    if (showForm || showEditPanel) {
      fetchJoiningCompanies()
    }
  }, [showForm, showEditPanel])

  // Click outside handler to close the searchable shop dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (shopDropdownRef.current && !shopDropdownRef.current.contains(event.target)) {
        setIsShopDropdownOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [shopDropdownRef])

  const fetchJoiningCompanies = async () => {
    try {
      const { data, error } = await supabase
        .from('joining_company_names')
        .select('*')
        .order('company_name', { ascending: true })

      if (error) throw error
      setJoiningCompanies(data || [])
    } catch (error) {
      console.error('Error fetching joining companies:', error)
    }
  }

  const fetchEmployees = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setEmployees(data || [])
    } catch (error) {
      console.error('Error fetching employees:', error)
      alert('Error fetching employees: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = searchTerm === '' ||
      emp.name_as_per_aadhar?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.employee_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.designation?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.joining_company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.mobile_no?.includes(searchTerm)

    const matchesShop = shopFilter === '' || emp.joining_company_name === shopFilter
    const matchesStatus = statusTab === 'All' || (emp.status || 'Active') === statusTab

    return matchesSearch && matchesShop && matchesStatus;
  })

  const pageSize = 15;
  const totalPages = Math.ceil(filteredEmployees.length / pageSize);
  const activePage = Math.min(currentPage, Math.max(1, totalPages));
  const paginatedEmployees = filteredEmployees.slice((activePage - 1) * pageSize, activePage * pageSize);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, shopFilter, statusTab]);

  const renderPagination = () => {
    if (totalPages <= 1) return null;
    return (
      <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-t border-gray-100 text-xs">
        <div className="text-gray-500">
          Showing <span className="font-semibold">{(activePage - 1) * pageSize + 1}</span> to <span className="font-semibold">{Math.min(activePage * pageSize, filteredEmployees.length)}</span> of <span className="font-semibold">{filteredEmployees.length}</span> employees
        </div>
        <div className="flex items-center gap-1.5">
          <button
            disabled={activePage === 1}
            type="button"
            onClick={() => setCurrentPage(activePage - 1)}
            className="px-2.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium rounded-md"
          >
            Previous
          </button>
          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(page => page === 1 || page === totalPages || Math.abs(page - activePage) <= 1)
              .map((page, index, arr) => {
                const showEllipsis = index > 0 && page - arr[index - 1] > 1;
                return (
                  <React.Fragment key={page}>
                    {showEllipsis && <span className="text-gray-400 px-1">...</span>}
                    <button
                      onClick={() => setCurrentPage(page)}
                      type="button"
                      className={`w-7 h-7 flex items-center justify-center font-medium rounded transition-colors ${activePage === page
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white border border-gray-300 hover:bg-gray-50 text-gray-700'
                        }`}
                    >
                      {page}
                    </button>
                  </React.Fragment>
                );
              })}
          </div>
          <button
            disabled={activePage === totalPages}
            type="button"
            onClick={() => setCurrentPage(activePage + 1)}
            className="px-2.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium rounded-md"
          >
            Next
          </button>
        </div>
      </div>
    );
  };

  const addFormEmployeeIdExists = formData.employee_id ? employees.some(emp => emp.employee_id === formData.employee_id) : false;
  const editFormEmployeeIdExists = editFormData.employee_id && editingEmployee ? employees.some(emp => emp.employee_id === editFormData.employee_id && emp.id !== editingEmployee.id) : false;


  const handleInputChange = (e) => {
    let { name, value } = e.target
    if (['name_as_per_aadhar', 'father_name', 'joining_place', 'branch_name', 'beneficiary_name', 'ifsc_code'].includes(name)) {
      value = value.toUpperCase()
    }
    if (name === 'aadhar_no') {
      value = value.replace(/\D/g, '').slice(0, 16)
    }
    if (name === 'current_account_no') {
      value = value.replace(/\D/g, '')
    }
    if (['mobile_no', 'family_mobile_no'].includes(name)) {
      value = value.replace(/\D/g, '').slice(0, 10)
    }
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleEditInputChange = (e) => {
    let { name, value } = e.target
    if (['name_as_per_aadhar', 'father_name', 'joining_place', 'branch_name', 'beneficiary_name', 'ifsc_code'].includes(name)) {
      value = value.toUpperCase()
    }
    if (name === 'aadhar_no') {
      value = value.replace(/\D/g, '').slice(0, 16)
    }
    if (name === 'current_account_no') {
      value = value.replace(/\D/g, '')
    }
    if (['mobile_no', 'family_mobile_no'].includes(name)) {
      value = value.replace(/\D/g, '').slice(0, 10)
    }
    setEditFormData(prev => ({ ...prev, [name]: value }))
  }

  // Handle file change in add form
  const handleFileChange = (e, fieldName) => {
    const file = e.target.files[0]
    if (!file) return

    const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf']
    if (!validTypes.includes(file.type)) {
      alert('Please upload a valid image (JPEG, PNG) or PDF file')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('File size should be less than 5MB')
      return
    }

    const previewUrl = URL.createObjectURL(file)

    setFormData(prev => ({ ...prev, [fieldName]: file }))
    setFilePreviews(prev => ({ ...prev, [fieldName]: previewUrl }))
  }

  // Remove file in add form
  const handleRemoveFile = (fieldName) => {
    setFormData(prev => ({ ...prev, [fieldName]: null }))
    setFilePreviews(prev => ({ ...prev, [fieldName]: null }))
  }

  // Handle file change in edit panel
  const handleEditFileChange = (e, fieldName) => {
    const file = e.target.files[0]
    if (!file) return

    const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf']
    if (!validTypes.includes(file.type)) {
      alert('Please upload a valid image (JPEG, PNG) or PDF file')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('File size should be less than 5MB')
      return
    }

    const previewUrl = URL.createObjectURL(file)

    setEditFormData(prev => ({ ...prev, [fieldName]: file }))
    setEditFilePreviews(prev => ({ ...prev, [fieldName]: previewUrl }))
  }

  // Remove file in edit panel
  const handleEditRemoveFile = (fieldName) => {
    setEditFormData(prev => ({ ...prev, [fieldName]: null }))
    setEditFilePreviews(prev => ({ ...prev, [fieldName]: null }))
  }

  const autoFillForm = () => {
    const sample = sampleEmployees[autoFillIndex % sampleEmployees.length]
    autoFillIndex++

    setFormData({
      employee_id: `EMP${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
      indent_no: `IND${Math.floor(Math.random() * 10000)}`,
      name_as_per_aadhar: sample.name_as_per_aadhar,
      father_name: sample.father_name,
      dob: sample.dob,
      gender: sample.gender,
      mobile_no: sample.mobile_no,
      candidate_email: sample.candidate_email,
      family_mobile_no: sample.family_mobile_no,
      date_of_joining: sample.date_of_joining,
      joining_place: sample.joining_place,
      designation: sample.designation,
      salary: sample.salary,
      joining_company_name: sample.joining_company_name,
      mode_of_attendance: sample.mode_of_attendance,
      aadhar_no: sample.aadhar_no,
      current_account_no: sample.current_account_no,
      ifsc_code: sample.ifsc_code,
      branch_name: sample.branch_name,
      payment_mode: sample.payment_mode,
      aadharFront: null,
      aadharBack: null,
      candidatePhoto: null,
      panCard: null,
      bankPassbook: null,
      resume: null
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setUploading(true)

    try {
      const { data: existing } = await supabase
        .from('employees')
        .select('employee_id')
        .eq('employee_id', formData.employee_id)
        .single()

      if (existing) {
        alert(`Employee ID ${formData.employee_id} already exists! Please use a different ID.`)
        setSaving(false)
        setUploading(false)
        return
      }

      const files = {
        aadharFront: formData.aadharFront,
        aadharBack: formData.aadharBack,
        candidatePhoto: formData.candidatePhoto,
        panCard: formData.panCard,
        bankPassbook: formData.bankPassbook,
        resume: formData.resume
      }

      const uploadedUrls = await uploadEmployeeDocuments(formData.employee_id, files)

      const employeeData = {
        employee_id: formData.employee_id,
        indent_no: formData.indent_no || null,
        name_as_per_aadhar: formData.name_as_per_aadhar,
        father_name: formData.father_name || null,
        dob: formData.dob,
        gender: formData.gender,
        mobile_no: formData.mobile_no,
        candidate_email: formData.candidate_email || null,
        family_mobile_no: formData.family_mobile_no || null,
        date_of_joining: formData.date_of_joining,
        joining_place: formData.joining_place,
        designation: formData.designation,
        salary: formData.salary ? parseFloat(formData.salary) : null,
        joining_company_name: formData.joining_company_name || null,
        mode_of_attendance: formData.mode_of_attendance,
        aadhar_no: formData.aadhar_no,
        current_account_no: formData.current_account_no,
        ifsc_code: formData.ifsc_code,
        branch_name: formData.branch_name,
        payment_mode: formData.payment_mode,
        beneficiary_name: formData.beneficiary_name || null,
        status: formData.status || 'Active',
        aadhar_front_image: uploadedUrls.aadharFront || '',
        aadhar_back_image: uploadedUrls.aadharBack || '',
        candidate_photo: uploadedUrls.candidatePhoto || '',
        pan_card_image: uploadedUrls.panCard || '',
        bank_passbook_image: uploadedUrls.bankPassbook || '',
        resume_url: uploadedUrls.resume || ''
      }

      const { data: newEmployee, error: insertError } = await supabase
        .from('employees')
        .insert([employeeData])
        .select()
        .single()

      if (insertError) throw insertError

      setEmployees([newEmployee, ...employees])
      alert(`Employee added successfully! ID: ${formData.employee_id}`)
      resetForm()
      setShowForm(false)
    } catch (error) {
      console.error('Error saving employee:', error)
      alert('Error saving employee: ' + error.message)
    } finally {
      setSaving(false)
      setUploading(false)
    }
  }

  const handleUpdate = async () => {
    setSaving(true)
    setUploading(true)

    try {
      // Get current employee data including employee_id
      const { data: currentEmployee } = await supabase
        .from('employees')
        .select('employee_id, aadhar_front_image, aadhar_back_image, candidate_photo, pan_card_image, bank_passbook_image, resume_url')
        .eq('id', editingEmployee.id)
        .single()

      // ADD THIS DUPLICATE CHECK
      // Check if employee_id has changed and validate duplicates
      if (editFormData.employee_id !== currentEmployee.employee_id) {
        const { data: existingEmployee } = await supabase
          .from('employees')
          .select('id')
          .eq('employee_id', editFormData.employee_id)
          .neq('id', editingEmployee.id)
          .single()

        if (existingEmployee) {
          alert('Employee ID already exists!')
          setSaving(false)
          setUploading(false)
          return
        }
      }

      // Prepare files for upload
      const files = {
        aadharFront: editFormData.aadharFront,
        aadharBack: editFormData.aadharBack,
        candidatePhoto: editFormData.candidatePhoto,
        panCard: editFormData.panCard,
        bankPassbook: editFormData.bankPassbook,
        resume: editFormData.resume
      }

      const uploadedUrls = await uploadEmployeeDocuments(editFormData.employee_id, files)

      // ADD employee_id TO THE UPDATE DATA
      const updateData = {
        employee_id: editFormData.employee_id,  // <-- ADD THIS LINE
        name_as_per_aadhar: editFormData.name_as_per_aadhar,
        date_of_joining: editFormData.date_of_joining,
        mobile_no: editFormData.mobile_no,
        father_name: editFormData.father_name || null,
        joining_place: editFormData.joining_place,
        designation: editFormData.designation,
        salary: editFormData.salary ? parseFloat(editFormData.salary) : null,
        candidate_email: editFormData.candidate_email || null,
        dob: editFormData.dob,
        gender: editFormData.gender,
        current_account_no: editFormData.current_account_no,
        ifsc_code: editFormData.ifsc_code,
        branch_name: editFormData.branch_name,
        payment_mode: editFormData.payment_mode,
        beneficiary_name: editFormData.beneficiary_name || null,
        mode_of_attendance: editFormData.mode_of_attendance,
        aadhar_no: editFormData.aadhar_no,
        family_mobile_no: editFormData.family_mobile_no || null,
        joining_company_name: editFormData.joining_company_name || null,
        status: editFormData.status || 'Active',
        updated_at: new Date(),
        aadhar_front_image: uploadedUrls.aadharFront || currentEmployee.aadhar_front_image,
        aadhar_back_image: uploadedUrls.aadharBack || currentEmployee.aadhar_back_image,
        candidate_photo: uploadedUrls.candidatePhoto || currentEmployee.candidate_photo,
        pan_card_image: uploadedUrls.panCard || currentEmployee.pan_card_image,
        bank_passbook_image: uploadedUrls.bankPassbook || currentEmployee.bank_passbook_image,
        resume_url: uploadedUrls.resume || currentEmployee.resume_url
      }

      const { error } = await supabase
        .from('employees')
        .update(updateData)
        .eq('id', editingEmployee.id)

      if (error) throw error

      await fetchEmployees()

      alert('Employee updated successfully!')
      setShowEditPanel(false)
      setEditingEmployee(null)
      setEditFormData({})
      setEditFilePreviews({
        aadharFront: null,
        aadharBack: null,
        candidatePhoto: null,
        panCard: null,
        bankPassbook: null,
        resume: null
      })
    } catch (error) {
      console.error('Error updating employee:', error)
      alert('Error updating employee: ' + error.message)
    } finally {
      setSaving(false)
      setUploading(false)
    }
  }

  const openEditPanel = (employee) => {
    setEditingEmployee(employee)
    setEditFormData({
      employee_id: employee.employee_id,  // <-- ADD THIS LINE
      name_as_per_aadhar: employee.name_as_per_aadhar,
      date_of_joining: employee.date_of_joining,
      mobile_no: employee.mobile_no,
      father_name: employee.father_name || '',
      joining_place: employee.joining_place,
      designation: employee.designation,
      salary: employee.salary || '',
      candidate_email: employee.candidate_email || '',
      dob: employee.dob || '',
      gender: employee.gender || '',
      current_account_no: employee.current_account_no || '',
      ifsc_code: employee.ifsc_code || '',
      branch_name: employee.branch_name || '',
      payment_mode: employee.payment_mode || 'Bank Transfer',
      beneficiary_name: employee.beneficiary_name || '',
      mode_of_attendance: employee.mode_of_attendance || 'Biometric',
      aadhar_no: employee.aadhar_no || '',
      family_mobile_no: employee.family_mobile_no || '',
      joining_company_name: employee.joining_company_name || '',
      status: employee.status || 'Active',
      aadharFront: null,
      aadharBack: null,
      candidatePhoto: null,
      panCard: null,
      bankPassbook: null,
      resume: null
    })

    setEditFilePreviews({
      aadharFront: employee.aadhar_front_image || null,
      aadharBack: employee.aadhar_back_image || null,
      candidatePhoto: employee.candidate_photo || null,
      panCard: employee.pan_card_image || null,
      bankPassbook: employee.bank_passbook_image || null,
      resume: employee.resume_url || null
    })

    setShowEditPanel(true)
  }

  const resetForm = () => {
    setFormData({
      employee_id: '',
      indent_no: '',
      name_as_per_aadhar: '',
      father_name: '',
      dob: '',
      gender: '',
      mobile_no: '',
      candidate_email: '',
      family_mobile_no: '',
      date_of_joining: '',
      joining_place: '',
      designation: '',
      salary: '',
      joining_company_name: '',
      mode_of_attendance: 'Biometric',
      status: 'Active',
      aadhar_no: '',
      current_account_no: '',
      ifsc_code: '',
      branch_name: '',
      payment_mode: 'Bank Transfer',
      beneficiary_name: '',
      aadharFront: null,
      aadharBack: null,
      candidatePhoto: null,
      panCard: null,
      bankPassbook: null,
      resume: null
    })
    setFilePreviews({
      aadharFront: null,
      aadharBack: null,
      candidatePhoto: null,
      panCard: null,
      bankPassbook: null,
      resume: null
    })
  }

  const handleViewDetails = (employee) => {
    setSelectedEmployee(employee)
    setShowDetailsModal(true)
  }

  const handleDelete = async (employee) => {
    if (!window.confirm(`Delete ${employee.name_as_per_aadhar}?`)) return

    try {
      const { error } = await supabase
        .from('employees')
        .delete()
        .eq('id', employee.id)

      if (error) throw error

      setEmployees(employees.filter(emp => emp.id !== employee.id))
      alert('Employee deleted successfully!')
    } catch (error) {
      console.error('Error deleting employee:', error)
      alert('Error deleting employee: ' + error.message)
    }
  }

  const handleExportCSV = () => {
    try {
      if (employees.length === 0) {
        alert('No employee data available to export');
        return;
      }

      const headers = [
        'employee_id',
        'indent_no',
        'name_as_per_aadhar',
        'father_name',
        'dob',
        'gender',
        'mobile_no',
        'candidate_email',
        'family_mobile_no',
        'date_of_joining',
        'joining_place',
        'designation',
        'salary',
        'joining_company_name',
        'mode_of_attendance',
        'aadhar_no',
        'current_account_no',
        'ifsc_code',
        'branch_name',
        'payment_mode',
        'beneficiary_name',
        'status'
      ];

      const csvRows = [headers.join(',')];

      employees.forEach(item => {
        const values = headers.map(header => {
          const val = item[header] === null || item[header] === undefined ? '' : String(item[header]);
          const escaped = val.replace(/"/g, '""');
          return escaped.includes(',') || escaped.includes('\n') || escaped.includes('"') ? `"${escaped}"` : escaped;
        });
        csvRows.push(values.join(','));
      });

      const csvContent = csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `employees_export_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Error exporting CSV:', error);
      alert('Failed to export CSV: ' + error.message);
    }
  };

  const handleImportCSV = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result;
        if (typeof text !== 'string') return;

        // Parse CSV into rows
        const parseCSV = (str) => {
          const lines = [];
          let row = [""];
          let inQuotes = false;

          for (let i = 0; i < str.length; i++) {
            const c = str[i];
            const next = str[i + 1];

            if (c === '"') {
              if (inQuotes && next === '"') {
                row[row.length - 1] += '"';
                i++;
              } else {
                inQuotes = !inQuotes;
              }
            } else if (c === ',' && !inQuotes) {
              row.push("");
            } else if ((c === '\r' || c === '\n') && !inQuotes) {
              if (c === '\r' && next === '\n') {
                i++;
              }
              lines.push(row);
              row = [""];
            } else {
              row[row.length - 1] += c;
            }
          }
          if (row.length > 1 || row[0] !== "") {
            lines.push(row);
          }
          return lines;
        };

        const rows = parseCSV(text);
        if (rows.length < 2) {
          alert('CSV file must contain a header row and at least one employee row');
          return;
        }

        const headers = rows[0].map(h => h.trim().toLowerCase());
        const expectedHeaders = [
          'employee_id',
          'indent_no',
          'name_as_per_aadhar',
          'father_name',
          'dob',
          'gender',
          'mobile_no',
          'candidate_email',
          'family_mobile_no',
          'date_of_joining',
          'joining_place',
          'designation',
          'salary',
          'joining_company_name',
          'mode_of_attendance',
          'aadhar_no',
          'current_account_no',
          'ifsc_code',
          'branch_name',
          'payment_mode',
          'beneficiary_name',
          'status'
        ];

        // Find match index for each expected field
        const headerIndices = {};
        expectedHeaders.forEach(field => {
          headerIndices[field] = headers.indexOf(field.toLowerCase());
        });

        // Verify that we have the absolute minimum required headers
        if (headerIndices['employee_id'] === -1 || headerIndices['name_as_per_aadhar'] === -1) {
          alert('CSV must contain at least "employee_id" and "name_as_per_aadhar" columns');
          return;
        }

        const employeesToImport = [];
        const existingIds = new Set(employees.map(emp => String(emp.employee_id).trim().toLowerCase()));
        const duplicates = [];

        for (let i = 1; i < rows.length; i++) {
          const row = rows[i];
          if (row.length === 1 && row[0] === '') continue; // Skip empty rows

          const employee = {};

          // Get values for expected headers
          expectedHeaders.forEach(field => {
            const idx = headerIndices[field];
            if (idx !== -1 && row[idx] !== undefined) {
              let val = row[idx].trim();
              if (field === 'salary') {
                employee[field] = val ? parseFloat(val) : null;
              } else if (val === '') {
                employee[field] = null;
              } else {
                employee[field] = val;
              }
            }
          });

          // Ensure required fields
          if (!employee.employee_id || !employee.name_as_per_aadhar) {
            continue;
          }

          // Check if employee_id already exists (Constraint: Do not change previous records, pop up error if exists)
          const cleanId = String(employee.employee_id).trim().toLowerCase();
          if (existingIds.has(cleanId)) {
            duplicates.push(employee.employee_id);
          }

          // Fallbacks for missing required DB columns
          if (!employee.status) employee.status = 'Active';
          if (!employee.mode_of_attendance) employee.mode_of_attendance = 'Biometric';
          if (!employee.payment_mode) employee.payment_mode = 'Bank Transfer';

          employeesToImport.push(employee);
        }

        if (duplicates.length > 0) {
          alert(`Error: The following Employee ID(s) already exist: ${duplicates.join(', ')}. Import aborted to prevent changing previous records.`);
          return;
        }

        if (employeesToImport.length === 0) {
          alert('No new employees found to import');
          return;
        }

        if (!window.confirm(`Are you sure you want to import ${employeesToImport.length} new employees?`)) {
          return;
        }

        setLoading(true);
        const { error } = await supabase
          .from('employees')
          .insert(employeesToImport);

        if (error) throw error;

        alert(`Successfully imported ${employeesToImport.length} new employees`);
        await fetchEmployees();
      } catch (error) {
        console.error('Error importing CSV:', error);
        alert('Failed to import CSV: ' + error.message);
      } finally {
        setLoading(false);
        e.target.value = ''; // Reset file input
      }
    };

    reader.readAsText(file);
  };

  // Render file upload component for add form
  const renderFileUpload = (fieldName, label, icon, required = false) => {
    return (
      <div className="space-y-1">
        <label className="block text-xs font-semibold text-gray-600">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        <div className="flex items-center gap-2 mt-1">
          {filePreviews[fieldName] ? (
            <div className="relative">
              {fieldName === 'resume' ? (
                <div className="flex items-center gap-2 px-3 py-2 border rounded bg-gray-50 text-sm text-blue-600">
                  <FileText size={16} />
                  <span>Resume Attached</span>
                </div>
              ) : (
                <img
                  src={filePreviews[fieldName]}
                  alt={fieldName}
                  className="w-16 h-16 object-cover rounded border"
                />
              )}
              <button
                type="button"
                onClick={() => handleRemoveFile(fieldName)}
                className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
              >
                <X size={12} />
              </button>
            </div>
          ) : (
            <label className="flex items-center gap-2 px-4 py-2 border-2 border-dashed rounded hover:border-indigo-500 cursor-pointer transition-colors w-full justify-center bg-gray-50/50">
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => handleFileChange(e, fieldName)}
                className="hidden"
                required={required}
              />
              {icon}
              <span className="text-sm text-gray-600">Upload File</span>
            </label>
          )}
        </div>
      </div>
    )
  }


  // Render file upload component for edit panel
  const renderEditFileUpload = (fieldName, label, icon) => {
    return (
      <div className="space-y-1">
        <label className="block text-xs font-medium text-gray-700">
          {label}
        </label>
        <div className="flex items-center gap-2">
          {editFilePreviews[fieldName] ? (
            <div className="relative">
              {fieldName === 'resume' ? (
                <a
                  href={editFilePreviews[fieldName]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3 py-1.5 border rounded bg-gray-50 text-xs text-blue-600 hover:bg-blue-50"
                >
                  <FileText size={14} />
                  View
                </a>
              ) : (
                <img
                  src={editFilePreviews[fieldName]}
                  alt={fieldName}
                  className="w-14 h-14 object-cover rounded border"
                />
              )}
              <button
                type="button"
                onClick={() => handleEditRemoveFile(fieldName)}
                className="absolute -top-2 -right-2 p-0.5 bg-red-500 text-white rounded-full hover:bg-red-600"
              >
                <X size={12} />
              </button>
            </div>
          ) : (
            <label className="flex items-center gap-1.5 px-3 py-1.5 border-2 border-dashed rounded hover:border-indigo-500 cursor-pointer transition-colors">
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => handleEditFileChange(e, fieldName)}
                className="hidden"
              />
              {icon}
              <span className="text-xs text-gray-600">Upload</span>
            </label>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-neutral-900 p-4 lg:p-5 space-y-3.5">
      {/* Open Borderless Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-neutral-900 tracking-tight">
            Employees Directory
          </h1>
          <p className="text-neutral-500 text-xs mt-0.5">Manage employee profiles, onboarding records, and shop assignments</p>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <label className="inline-flex items-center gap-1 px-2 py-1 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200/60 transition-colors cursor-pointer text-[11px] font-medium rounded-md">
            <Upload size={12} className="text-neutral-400" />
            Import CSV
            <input
              type="file"
              accept=".csv"
              onChange={handleImportCSV}
              className="hidden"
            />
          </label>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1 px-2 py-1 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200/60 transition-colors text-[11px] font-medium rounded-md cursor-pointer"
          >
            <ExternalLink size={12} className="text-neutral-400" />
            Export CSV
          </button>
          <button
            onClick={() => setShowDashboardCards(prev => !prev)}
            className="border border-black/20 rounded-lg inline-flex items-center gap-1 px-2 py-1 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200/60 transition-colors text-[11px] font-medium rounded-md cursor-pointer"
            title={showDashboardCards ? 'Hide dashboard cards' : 'Show dashboard cards'}
          >
            {showDashboardCards ? <EyeOff size={12} className="text-neutral-400" /> : <Eye size={12} className="text-neutral-400" />}
            <span>{showDashboardCards ? 'Hide Cards' : 'Show Cards'}</span>
          </button>
         
          <button
            onClick={() => {
              resetForm()
              setShowForm(true)
            }}
            className="ml-1.5 inline-flex items-center gap-1 px-3 py-1 bg-neutral-900 hover:bg-neutral-800 text-white font-medium text-[11px] rounded-full transition-colors cursor-pointer"
          >
            <UserPlus size={12} />
            <span>New Employee</span>
          </button>
        </div>
      </div>

      {/* Interactive Workforce Chart Cards */}
      {showDashboardCards && (() => {
        const activeCount = employees.filter(e => (e.status || 'Active') === 'Active').length;
        const inactiveCount = employees.filter(e => e.status === 'Inactive').length;
        const leftCount = employees.filter(e => e.status === 'Left').length;
        const totalEmp = employees.length || 1;
        const activePct = Math.round((activeCount / totalEmp) * 100);

        // Top 4 shops by headcount
        const shopCounts = {};
        employees.forEach(e => {
          const s = e.joining_company_name || e.joining_place || 'Unassigned';
          shopCounts[s] = (shopCounts[s] || 0) + 1;
        });
        const topShops = Object.entries(shopCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4);
        const maxShopCount = topShops[0]?.[1] || 1;

        // Last 6 months joining trend
        const now = new Date();
        const joinMonths = Array.from({ length: 6 }, (_, i) => {
          const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          const label = d.toLocaleDateString('en-US', { month: 'short' });
          const count = employees.filter(e => (e.date_of_joining || '').startsWith(key)).length;
          return { key, label, count };
        });
        const maxJoin = Math.max(1, ...joinMonths.map(m => m.count));
        const sparkW = 200;
        const sparkH = 44;
        const pts = joinMonths.map((m, i) => ({
          ...m,
          x: (i / 5) * (sparkW - 16) + 8,
          y: sparkH - 8 - (m.count / maxJoin) * (sparkH - 16)
        }));
        const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
        const areaD = `${lineD} L ${pts[pts.length - 1].x.toFixed(1)},${sparkH} L ${pts[0].x.toFixed(1)},${sparkH} Z`;

        return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* Card 1: Workforce Status Donut & Interactive Filter */}
            <div className="bg-white rounded-xl border border-neutral-200 p-4 animate-card-1 flex items-center justify-between gap-4">
              <div className="space-y-2 flex-1 min-w-0">
                <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Workforce Status</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-semibold text-neutral-900 tabular-nums">{employees.length}</span>
                  <span className="text-[11px] font-medium text-emerald-600">{activePct}% active</span>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    { key: 'Active', count: activeCount, dot: 'bg-emerald-500' },
                    { key: 'Inactive', count: inactiveCount, dot: 'bg-amber-400' },
                    { key: 'Left', count: leftCount, dot: 'bg-rose-500' },
                  ].map(s => (
                    <button
                      key={s.key}
                      onClick={() => setStatusTab(statusTab === s.key ? 'All' : s.key)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium transition-colors cursor-pointer ${
                        statusTab === s.key ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                      {s.key}: {s.count}
                    </button>
                  ))}
                </div>
              </div>
              <svg viewBox="0 0 42 42" className="w-16 h-16 shrink-0 -rotate-90">
                <circle cx="21" cy="21" r="15.915" fill="none" stroke="#f5f5f5" strokeWidth="4.5" />
                <circle cx="21" cy="21" r="15.915" fill="none" stroke="#22c55e" strokeWidth="4.5" strokeDasharray={`${(activeCount / totalEmp) * 100} 100`} strokeLinecap="round" className="transition-all duration-700" />
                {inactiveCount > 0 && (
                  <circle cx="21" cy="21" r="15.915" fill="none" stroke="#fbbf24" strokeWidth="4.5" strokeDasharray={`${(inactiveCount / totalEmp) * 100} 100`} strokeDashoffset={`-${(activeCount / totalEmp) * 100}`} />
                )}
              </svg>
            </div>

            {/* Card 2: Top Shops Interactive Horizontal Bars */}
            <div className="bg-white rounded-xl border border-neutral-200 p-4 animate-card-2">
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Headcount by Shop</p>
                {shopFilter && (
                  <button onClick={() => { setShopFilter(''); setShopSearchInput(''); }} className="text-[10px] text-neutral-500 hover:text-neutral-900 cursor-pointer">
                    Clear
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {topShops.map(([shop, count]) => (
                  <div
                    key={shop}
                    onClick={() => {
                      const next = shopFilter === shop ? '' : shop;
                      setShopFilter(next);
                      setShopSearchInput(next);
                    }}
                    className="cursor-pointer group"
                  >
                    <div className="flex items-center justify-between text-[11px] mb-0.5">
                      <span className={`truncate max-w-[140px] ${shopFilter === shop ? 'font-semibold text-neutral-900' : 'text-neutral-600 group-hover:text-neutral-900'}`}>{shop}</span>
                      <span className="font-mono font-medium text-neutral-800 tabular-nums">{count}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full animate-grow-x transition-colors ${shopFilter === shop ? 'bg-neutral-900' : 'bg-emerald-500 group-hover:bg-emerald-600'}`}
                        style={{ width: `${Math.max(8, (count / maxShopCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Card 3: 6-Month Joining Trend Interactive Sparkline */}
            <div className="bg-white rounded-xl border border-neutral-200 p-4 animate-card-3 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-1">
                <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">Joining Trend (6M)</p>
                <span className="text-[11px] font-medium text-neutral-900 tabular-nums">
                  {hoveredJoinIdx !== null && pts[hoveredJoinIdx]
                    ? `${pts[hoveredJoinIdx].label}: ${pts[hoveredJoinIdx].count} joined`
                    : `${joinMonths.reduce((s, m) => s + m.count, 0)} joined`}
                </span>
              </div>
              <svg viewBox={`0 0 ${sparkW} ${sparkH}`} className="w-full h-12 overflow-visible" onMouseLeave={() => setHoveredJoinIdx(null)}>
                <path d={areaD} fill="rgba(34, 197, 94, 0.12)" />
                <path d={lineD} fill="none" stroke="#22c55e" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                {pts.map((p, i) => (
                  <g key={p.key} onMouseEnter={() => setHoveredJoinIdx(i)} className="cursor-pointer">
                    <circle cx={p.x} cy={p.y} r={hoveredJoinIdx === i ? 4 : 2.5} fill={hoveredJoinIdx === i ? '#111827' : '#22c55e'} className="transition-all duration-150" />
                    <rect x={p.x - 14} y={0} width={28} height={sparkH} fill="transparent" />
                  </g>
                ))}
              </svg>
              <div className="flex justify-between text-[10px] text-neutral-400 pt-1">
                {joinMonths.map(m => (
                  <span key={m.key}>{m.label}</span>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Unique Status Tabs + View Toggle + Search/Shop Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          {[
            { key: 'All', count: employees.length },
            { key: 'Active', count: employees.filter(e => (e.status || 'Active') === 'Active').length },
            { key: 'Inactive', count: employees.filter(e => e.status === 'Inactive').length },
            { key: 'Left', count: employees.filter(e => e.status === 'Left').length },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setStatusTab(tab.key)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                statusTab === tab.key
                  ? 'bg-neutral-900 text-white'
                  : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50'
              }`}
            >
              <span>{tab.key}</span>
              <span className={`text-[10px] tabular-nums px-1.5 py-0.2 rounded-full ${
                statusTab === tab.key ? 'bg-white/20 text-white' : 'bg-neutral-100 text-neutral-500'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative w-56">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              placeholder="Search name, ID, shop..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-neutral-400 text-xs text-neutral-900 placeholder-neutral-400 transition-colors"
            />
          </div>

          {/* Company / Shop Filter */}
          <div className="relative min-w-[170px]">
            <div
              onClick={() => setIsShopDropdownOpen(!isShopDropdownOpen)}
              className="w-full px-3 py-1.5 bg-white border border-neutral-200 rounded-lg text-xs cursor-pointer font-medium flex items-center justify-between gap-2 text-neutral-700 hover:border-neutral-300"
            >
              <div className="flex items-center gap-1.5 truncate">
                <Building2 size={13} className="text-neutral-400 shrink-0" />
                <span className="truncate">{shopFilter || 'All Company'}</span>
              </div>
              <div className="flex items-center gap-1">
                {shopFilter ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setShopFilter('')
                      setShopSearchInput('')
                    }}
                    className="p-0.5 hover:bg-neutral-100 rounded text-neutral-400 hover:text-neutral-700"
                  >
                    <X size={12} />
                  </button>
                ) : null}
                <ChevronDown size={12} className="text-neutral-400" />
              </div>
            </div>

            {isShopDropdownOpen && (
              <div className="absolute z-50 left-0 right-0 mt-1 bg-white rounded-lg border border-neutral-200 max-h-60 overflow-y-auto p-1 text-xs">
                <div
                  onClick={() => {
                    setShopFilter('')
                    setShopSearchInput('')
                    setIsShopDropdownOpen(false)
                  }}
                  className="px-3 py-2 text-neutral-700 hover:bg-neutral-100 cursor-pointer font-medium rounded-md border-b border-neutral-100"
                >
                  All Company (Clear)
                </div>
                {joiningCompanies
                  .filter(company =>
                    !shopSearchInput ||
                    company.company_name?.toLowerCase().includes(shopSearchInput.toLowerCase())
                  )
                  .map((company) => (
                    <div
                      key={company.id}
                      onClick={() => {
                        setShopFilter(company.company_name)
                        setShopSearchInput(company.company_name)
                        setIsShopDropdownOpen(false)
                      }}
                      className={`px-3 py-2 text-neutral-700 hover:bg-neutral-100 cursor-pointer rounded-md transition-colors ${shopFilter === company.company_name ? 'bg-neutral-100 font-semibold text-neutral-900' : ''}`}
                    >
                      {company.company_name}
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Table / Cards View Switcher */}
          <div className="flex items-center gap-0.5">
            <button
              onClick={() => setViewLayout('table')}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${viewLayout === 'table' ? 'bg-neutral-900 text-white' : 'text-neutral-400 hover:text-neutral-900'}`}
              title="Table View"
            >
              <List size={14} />
            </button>
            <button
              onClick={() => setViewLayout('cards')}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${viewLayout === 'cards' ? 'bg-neutral-900 text-white' : 'text-neutral-400 hover:text-neutral-900'}`}
              title="Cards Grid View"
            >
              <LayoutGrid size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Content Area (Table or Cards Grid) */}
      {viewLayout === 'cards' ? (
        <div key={`cards-${statusTab}-${activePage}`} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 animate-tab-enter">
          {loading ? (
            <div className="col-span-full py-16 text-center text-neutral-500 text-xs">Loading employees...</div>
          ) : paginatedEmployees.length === 0 ? (
            <div className="col-span-full py-16 text-center text-neutral-500 text-xs bg-white rounded-xl border border-neutral-200">No employees found</div>
          ) : (
            paginatedEmployees.map(emp => (
              <div
                key={emp.id}
                onClick={() => handleViewDetails(emp)}
                className="bg-white rounded-xl border border-neutral-200 p-4 hover:border-neutral-300 transition-colors cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {emp.candidate_photo ? (
                      <img src={emp.candidate_photo} alt={emp.name_as_per_aadhar} className="w-9 h-9 rounded-full object-cover border border-neutral-200 shrink-0" />
                    ) : (
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${getAvatarColor(emp.name_as_per_aadhar)}`}>
                        {emp.name_as_per_aadhar?.charAt(0).toUpperCase() || '?'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-neutral-900 truncate">{emp.name_as_per_aadhar}</p>
                      <p className="text-[11px] text-neutral-400 font-mono truncate">{emp.employee_id}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border shrink-0 ${
                    (emp.status || 'Active') === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                    emp.status === 'Inactive' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                    'bg-rose-50 text-rose-700 border-rose-200'
                  }`}>
                    {emp.status || 'Active'}
                  </span>
                </div>
                <div className="text-[11px] text-neutral-500 space-y-1 pt-2 border-t border-neutral-100">
                  <div className="flex justify-between"><span className="text-neutral-400">Role</span><span className="font-medium text-neutral-800 truncate max-w-[140px]">{emp.designation || '-'}</span></div>
                  <div className="flex justify-between"><span className="text-neutral-400">Shop</span><span className="text-neutral-700 truncate max-w-[140px]">{emp.joining_company_name || '-'}</span></div>
                  <div className="flex justify-between"><span className="text-neutral-400">Mobile</span><span className="font-mono text-neutral-700">{emp.mobile_no || '-'}</span></div>
                </div>
                <div className="flex justify-end gap-1.5 pt-2 border-t border-neutral-100" onClick={e => e.stopPropagation()}>
                  <button onClick={() => openEditPanel(emp)} className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-neutral-200 hover:bg-neutral-50 text-neutral-700 cursor-pointer">Edit</button>
                  <button onClick={() => handleDelete(emp)} className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-neutral-200 hover:bg-rose-50 hover:border-rose-200 text-rose-600 cursor-pointer">Delete</button>
                </div>
              </div>
            ))
          )}
          <div className="col-span-full">{renderPagination()}</div>
        </div>
      ) : (
      <div key={`table-${statusTab}-${activePage}`} className="bg-white rounded-xl overflow-hidden border border-neutral-200 animate-tab-enter">
        <div className="overflow-x-auto overflow-y-auto max-h-[70vh] scrollbar-thin">
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 z-10">
              <tr className="border-b border-neutral-200 bg-white">
                <th className="text-left px-3 py-2.5 font-medium text-neutral-400 text-[11px]">Employee ID</th>
                <th className="text-left px-3 py-2.5 font-medium text-neutral-400 text-[11px]">Name</th>
                <th className="text-left px-3 py-2.5 font-medium text-neutral-400 text-[11px]">Date Of Joining</th>
                <th className="text-left px-3 py-2.5 font-medium text-neutral-400 text-[11px]">Mobile Number</th>
                <th className="text-left px-3 py-2.5 font-medium text-neutral-400 text-[11px]">Father Name</th>
                <th className="text-left px-3 py-2.5 font-medium text-neutral-400 text-[11px]">Work Location</th>
                <th className="text-left px-3 py-2.5 font-medium text-neutral-400 text-[11px]">Designation</th>
                <th className="text-left px-3 py-2.5 font-medium text-neutral-400 text-[11px]">Shop Name</th>
                <th className="text-left px-3 py-2.5 font-medium text-neutral-400 text-[11px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan="9" className="text-center py-10 text-neutral-500 text-xs">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-neutral-200 border-t-neutral-900 rounded-full animate-spin"></div>
                      Loading employees data...
                    </div>
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center py-10 text-neutral-500 text-xs">No employees found</td>
                </tr>
              ) : (
                paginatedEmployees.map((emp) => (
                  <tr
                    key={emp.id}
                    className="hover:bg-neutral-50 cursor-pointer transition-colors"
                    onClick={() => handleViewDetails(emp)}
                  >
                    <td className="px-3 py-2 font-mono font-medium text-neutral-600 text-xs">
                      {emp.employee_id}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        {emp.candidate_photo ? (
                          <img
                            src={emp.candidate_photo}
                            alt={emp.name_as_per_aadhar}
                            className="w-6 h-6 rounded-full object-cover border border-neutral-200 flex-shrink-0"
                          />
                        ) : (
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold flex-shrink-0 ${getAvatarColor(emp.name_as_per_aadhar)}`}>
                            {emp.name_as_per_aadhar?.charAt(0).toUpperCase() || '?'}
                          </div>
                        )}
                        <span className="font-semibold text-xs text-neutral-900">
                          {emp.name_as_per_aadhar}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-neutral-600 font-mono text-[11px]">
                      {emp.date_of_joining}
                    </td>
                    <td className="px-3 py-2 text-neutral-600 font-mono text-[11px]">
                      {emp.mobile_no}
                    </td>
                    <td className="px-3 py-2 text-neutral-600">
                      {emp.father_name || '-'}
                    </td>
                    <td className="px-3 py-2 text-neutral-600">
                      {emp.joining_place}
                    </td>
                    <td className="px-3 py-2 font-medium text-neutral-800">
                      {emp.designation}
                    </td>
                    <td className="px-3 py-2 text-neutral-600">
                      {emp.joining_company_name || '-'}
                    </td>

                    <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditPanel(emp);
                          }}
                          className="p-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-100 transition-colors cursor-pointer text-neutral-700"
                          title="Edit Employee"
                        >
                          <Edit size={13} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(emp);
                          }}
                          className="p-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer text-rose-600"
                          title="Delete Employee"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {renderPagination()}
      </div>
      )}

      {/* Modal Popup for Add Employee Form */}
      {showForm && (
        <div className="fixed inset-0 bg-neutral-900/25 z-50 flex items-center justify-center p-4 animate-modal-backdrop" onClick={() => setShowForm(false)}>
          <div className="bg-white border border-neutral-200 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto animate-modal-panel" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center px-5 py-3.5 border-b border-neutral-200 sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-sm font-semibold text-neutral-900">Add New Employee</h2>
                <p className="text-[11px] text-neutral-500">Create a new employee profile or share the self-registration QR</p>
              </div>
              <button onClick={() => setShowForm(false)} className="p-1.5 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 rounded-md transition-colors cursor-pointer">
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="p-5">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Self-Registration QR Code Card */}
                  <div className="lg:col-span-3 bg-[#f8f9fa] border border-neutral-200 rounded-xl p-4 flex flex-col md:flex-row items-center gap-4 mb-1 animate-card-1">
                    <div className="bg-white p-2 rounded-lg border border-neutral-200 shrink-0">
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(window.location.origin + '/register')}`}
                        alt="Registration QR Code"
                        className="w-[96px] h-[96px] block"
                      />
                    </div>
                    <div className="flex-1 text-center md:text-left space-y-1.5">
                      <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-medium">
                        <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                        Self-Registration
                      </div>
                      <h4 className="text-xs font-semibold text-neutral-900">
                        Let Candidates Fill Out Their Form
                      </h4>
                      <p className="text-[11px] text-neutral-500 max-w-lg leading-relaxed">
                        Ask candidates to scan this QR code on their phone to fill out details and upload Aadhar, PAN, photo, and resume directly.
                      </p>
                      <div className="pt-0.5 flex flex-wrap gap-2 justify-center md:justify-start">
                        <a
                          href="/register"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white bg-neutral-900 hover:bg-neutral-800 px-3 py-1 rounded-md transition-colors"
                        >
                          Open Page <ExternalLink size={12} />
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Personal Information Section */}
                  <div className="lg:col-span-3 mt-2">
                    <h3 className="text-md font-medium text-gray-700 mb-3 pb-2 border-b border-gray-200">Personal Information</h3>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Employee ID <span className="text-red-500">*</span>{" (as per biometric)"}</label>
                    <input
                      type="text"
                      name="employee_id"
                      value={formData.employee_id}
                      onChange={handleInputChange}
                      placeholder="e.g., 1001"
                      className={`w-full px-3 py-2 border text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 ${addFormEmployeeIdExists ? 'border-red-500 focus:ring-red-500 focus:border-red-500 bg-red-50' : 'border-gray-300 bg-white'
                        }`}
                      required
                    />
                    {addFormEmployeeIdExists && (
                      <p className="text-red-500 text-xs mt-1">Employee ID already exists in DB!</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name <span className="text-red-500">*</span></label>
                    <input type="text" name="name_as_per_aadhar" value={formData.name_as_per_aadhar} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 uppercase" required />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Father's Name <span className="text-red-500">*</span></label>
                    <input type="text" name="father_name" value={formData.father_name} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 uppercase" required />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth <span className="text-red-500">*</span></label>
                    <input type="date" name="dob" value={formData.dob} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500" required />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Gender <span className="text-red-500">*</span></label>
                    <select name="gender" value={formData.gender} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500" required>
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mobile No <span className="text-red-500">*</span></label>
                    <input
                      type="tel"
                      name="mobile_no"
                      value={formData.mobile_no}
                      onChange={handleInputChange}
                      maxLength={10}
                      pattern="[0-9]{10}"
                      inputMode="numeric"
                      placeholder="Enter 10 digit mobile number"
                      className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input type="email" name="candidate_email" value={formData.candidate_email} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Family Mobile No</label>
                    <input
                      type="tel"
                      name="family_mobile_no"
                      value={formData.family_mobile_no}
                      onChange={handleInputChange}
                      maxLength={10}
                      pattern="[0-9]{10}"
                      inputMode="numeric"
                      placeholder="Enter 10 digit mobile number"
                      className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>

                  {/* Employment Information Section */}
                  <div className="lg:col-span-3 mt-2">
                    <h3 className="text-md font-medium text-gray-700 mb-3 pb-2 border-b border-gray-200">Employment Information</h3>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Date of Joining <span className="text-red-500">*</span></label>
                    <input type="date" name="date_of_joining" value={formData.date_of_joining} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500" required />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Joining Place <span className="text-red-500">*</span></label>
                    <input type="text" name="joining_place" value={formData.joining_place} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 uppercase" required />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Designation <span className="text-red-500">*</span></label>
                    <select
                      name="designation"
                      value={formData.designation}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                      required
                    >
                      <option value="">Select Designation</option>
                      <option value="Employee">Employee</option>
                      <option value="Manager">Manager</option>
                      <option value="HOD">HOD</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Joining Shop Name</label>
                    <select
                      name="joining_company_name"
                      value={formData.joining_company_name}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    >
                      <option value="">Select Shop</option>
                      {joiningCompanies.map((company) => (
                        <option key={company.id} value={company.company_name}>
                          {company.company_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mode of Attendance</label>
                    <select name="mode_of_attendance" value={formData.mode_of_attendance} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500">
                      <option value="Biometric">Biometric</option>
                      <option value="Manual">Manual</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Employee Status <span className="text-red-500">*</span></label>
                    <select name="status" value={formData.status} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500">
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Aadhar No <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      name="aadhar_no"
                      value={formData.aadhar_no}
                      onChange={handleInputChange}
                      maxLength={16}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="Enter Aadhar Number"
                      className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                      required
                    />
                  </div>

                  {/* Banking Information Section */}
                  <div className="lg:col-span-3 mt-2">
                    <h3 className="text-md font-medium text-gray-700 mb-3 pb-2 border-b border-gray-200">Banking Information</h3>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Account No <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      name="current_account_no"
                      value={formData.current_account_no}
                      onChange={handleInputChange}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="Enter Account Number"
                      className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">IFSC Code <span className="text-red-500">*</span></label>
                    <input type="text" name="ifsc_code" value={formData.ifsc_code} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 uppercase" required />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Branch Name <span className="text-red-500">*</span></label>
                    <input type="text" name="branch_name" value={formData.branch_name} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 uppercase" required />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Payment Mode <span className="text-red-500">*</span></label>
                    <select name="payment_mode" value={formData.payment_mode} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500" required>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Cash">Cash</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Beneficiary Name</label>
                    <input type="text" name="beneficiary_name" value={formData.beneficiary_name} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300  focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 uppercase" />
                  </div>

                  {/* Documents Section */}
                  <div className="lg:col-span-3 mt-4">
                    <h3 className="text-md font-medium text-gray-700 mb-3 pb-2 border-b border-gray-200 flex items-center gap-1.5">
                      <Upload size={16} className="text-indigo-600" />
                      Documents
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                      {renderFileUpload('candidatePhoto', 'Photo', <User size={14} />)}
                      {renderFileUpload('aadharFront', 'Aadhar Front', <Image size={14} />)}
                      {renderFileUpload('aadharBack', 'Aadhar Back', <Image size={14} />)}
                      {renderFileUpload('panCard', 'PAN Card', <CreditCard size={14} />)}
                      {renderFileUpload('bankPassbook', 'Passbook', <BookOpen size={14} />)}
                      {renderFileUpload('resume', 'Resume', <FileText size={14} />)}
                    </div>
                  </div>

                </div>
              </div>

              <div className="flex justify-end gap-2 px-5 py-3 border-t border-neutral-200 bg-white sticky bottom-0 rounded-b-xl">
                <button type="button" onClick={() => setShowForm(false)} className="px-3.5 py-1.5 bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50 rounded-lg text-xs font-medium cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving || uploading} className="px-4 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white rounded-lg disabled:opacity-50 transition-colors flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                  {(saving || uploading) && <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>}
                  {uploading ? 'Uploading...' : saving ? 'Saving...' : 'Save Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Employee Slide Panel - Right to Left */}
      <div className={`fixed inset-0 overflow-hidden z-50 ${showEditPanel ? 'pointer-events-auto' : 'pointer-events-none'}`}>
        {/* Overlay */}
        <div
          className={`absolute inset-0 bg-neutral-900/25 transition-opacity duration-300 ${showEditPanel ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => {
            setShowEditPanel(false)
            setEditingEmployee(null)
          }}
        />

        {/* Slide Panel */}
        <div className={`absolute inset-y-0 right-0 max-w-3xl w-full bg-white border-l border-neutral-200 transform transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${showEditPanel ? 'translate-x-0' : 'translate-x-full'}`}>
          {editingEmployee && (
            <div key={editingEmployee.id} className="h-full flex flex-col">
              {/* Compact Editorial Header (matching Details panel) */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 bg-white">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() => {
                      setShowEditPanel(false)
                      setEditingEmployee(null)
                    }}
                    className="p-1.5 hover:bg-neutral-100 text-neutral-500 hover:text-neutral-900 rounded-md transition-colors cursor-pointer"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  {editFilePreviews.candidatePhoto ? (
                    <img
                      src={editFilePreviews.candidatePhoto}
                      alt={editingEmployee.name_as_per_aadhar}
                      className="w-10 h-10 rounded-full object-cover border border-neutral-200 shrink-0"
                    />
                  ) : (
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm shrink-0 ${getAvatarColor(editingEmployee.name_as_per_aadhar)}`}>
                      {editingEmployee.name_as_per_aadhar?.charAt(0).toUpperCase() || '?'}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="font-semibold text-base text-neutral-900 truncate">{editingEmployee.name_as_per_aadhar}</h2>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border shrink-0 ${
                        (editFormData.status || 'Active') === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        editFormData.status === 'Inactive' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                        'bg-rose-50 text-rose-700 border-rose-200'
                      }`}>
                        Status: {editFormData.status || 'Active'}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-500 truncate">
                      Editing • {editingEmployee.designation || 'Employee'} • <span className="font-mono">{editingEmployee.employee_id}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={handleUpdate}
                    disabled={saving || uploading}
                    className="px-3 py-1.5 text-xs font-medium rounded-md bg-neutral-900 hover:bg-neutral-800 text-white disabled:opacity-50 transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    {(saving || uploading) && <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>}
                    {uploading ? 'Uploading...' : saving ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    onClick={() => {
                      setShowEditPanel(false)
                      setEditingEmployee(null)
                    }}
                    className="p-1.5 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 rounded-md transition-colors cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Compact Borderless Content (matching Details panel structure) */}
              <div className="flex-1 overflow-y-auto bg-white px-6 py-5 space-y-5 scrollbar-thin">
                {/* Personal Information Section */}
                <section className="pb-4 border-b border-neutral-100 animate-card-1">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-3">
                    Personal Information
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3">
                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Employee ID</label>
                      <input
                        type="text"
                        name="employee_id"
                        value={editFormData.employee_id || ''}
                        onChange={handleEditInputChange}
                        placeholder="Enter Employee ID"
                        className={`w-full px-0 py-1 text-xs font-medium font-mono bg-transparent border-0 border-b rounded-none focus:outline-none focus:ring-0 ${editFormEmployeeIdExists ? 'border-rose-500 text-rose-700' : 'border-neutral-200 focus:border-neutral-900 text-neutral-900'}`}
                      />
                      {editFormEmployeeIdExists && (
                        <p className="text-rose-600 text-[10px] mt-0.5">ID already exists</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Full Name <span className="text-rose-500">*</span></label>
                      <input
                        type="text"
                        name="name_as_per_aadhar"
                        value={editFormData.name_as_per_aadhar || ''}
                        onChange={handleEditInputChange}
                        className="w-full px-0 py-1 text-xs font-medium bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900 uppercase"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Father&apos;s Name <span className="text-rose-500">*</span></label>
                      <input
                        type="text"
                        name="father_name"
                        value={editFormData.father_name || ''}
                        onChange={handleEditInputChange}
                        className="w-full px-0 py-1 text-xs font-medium bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900 uppercase"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Date of Birth <span className="text-rose-500">*</span></label>
                      <input
                        type="date"
                        name="dob"
                        value={editFormData.dob || ''}
                        onChange={handleEditInputChange}
                        className="w-full px-0 py-1 text-xs font-medium font-mono bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Gender <span className="text-rose-500">*</span></label>
                      <select
                        name="gender"
                        value={editFormData.gender || ''}
                        onChange={handleEditInputChange}
                        className="w-full px-0 py-1 text-xs font-medium bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900 cursor-pointer"
                        required
                      >
                        <option value="">Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Mobile No <span className="text-rose-500">*</span></label>
                      <input
                        type="tel"
                        name="mobile_no"
                        value={editFormData.mobile_no || ''}
                        onChange={handleEditInputChange}
                        maxLength={10}
                        pattern="[0-9]{10}"
                        inputMode="numeric"
                        placeholder="10 digit number"
                        className="w-full px-0 py-1 text-xs font-medium font-mono bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Family Mobile</label>
                      <input
                        type="tel"
                        name="family_mobile_no"
                        value={editFormData.family_mobile_no || ''}
                        onChange={handleEditInputChange}
                        maxLength={10}
                        pattern="[0-9]{10}"
                        inputMode="numeric"
                        placeholder="10 digit number"
                        className="w-full px-0 py-1 text-xs font-medium font-mono bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Email</label>
                      <input
                        type="email"
                        name="candidate_email"
                        value={editFormData.candidate_email || ''}
                        onChange={handleEditInputChange}
                        placeholder="name@company.com"
                        className="w-full px-0 py-1 text-xs font-medium bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900"
                      />
                    </div>
                  </div>
                </section>

                {/* Employment Information Section */}
                <section className="pb-4 border-b border-neutral-100 animate-card-2">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-3">
                    Employment Information
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3">
                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Date of Joining <span className="text-rose-500">*</span></label>
                      <input
                        type="date"
                        name="date_of_joining"
                        value={editFormData.date_of_joining || ''}
                        onChange={handleEditInputChange}
                        className="w-full px-0 py-1 text-xs font-medium font-mono bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Work Location <span className="text-rose-500">*</span></label>
                      <input
                        type="text"
                        name="joining_place"
                        value={editFormData.joining_place || ''}
                        onChange={handleEditInputChange}
                        className="w-full px-0 py-1 text-xs font-medium bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900 uppercase"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Designation <span className="text-rose-500">*</span></label>
                      <select
                        name="designation"
                        value={editFormData.designation || ''}
                        onChange={handleEditInputChange}
                        className="w-full px-0 py-1 text-xs font-medium bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900 cursor-pointer"
                        required
                      >
                        <option value="">Select Designation</option>
                        <option value="Employee">Employee</option>
                        <option value="Manager">Manager</option>
                        <option value="HOD">HOD</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Shop Name</label>
                      <select
                        name="joining_company_name"
                        value={editFormData.joining_company_name || ''}
                        onChange={handleEditInputChange}
                        className="w-full px-0 py-1 text-xs font-medium bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900 cursor-pointer"
                      >
                        <option value="">Select Shop</option>
                        {joiningCompanies.map((company) => (
                          <option key={company.id} value={company.company_name}>
                            {company.company_name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Monthly Salary</label>
                      <input
                        type="number"
                        name="salary"
                        value={editFormData.salary || ''}
                        onChange={handleEditInputChange}
                        className="w-full px-0 py-1 text-xs font-semibold font-mono bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-emerald-700"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Attendance Mode</label>
                      <select
                        name="mode_of_attendance"
                        value={editFormData.mode_of_attendance || 'Biometric'}
                        onChange={handleEditInputChange}
                        className="w-full px-0 py-1 text-xs font-medium bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900 cursor-pointer"
                      >
                        <option value="Biometric">Biometric</option>
                        <option value="Manual">Manual</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Status <span className="text-rose-500">*</span></label>
                      <select
                        name="status"
                        value={editFormData.status || 'Active'}
                        onChange={handleEditInputChange}
                        className="w-full px-0 py-1 text-xs font-medium bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900 cursor-pointer"
                        required
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Aadhar No <span className="text-rose-500">*</span></label>
                      <input
                        type="text"
                        name="aadhar_no"
                        value={editFormData.aadhar_no || ''}
                        onChange={handleEditInputChange}
                        maxLength={16}
                        inputMode="numeric"
                        pattern="[0-9]*"
                        placeholder="Enter Aadhar Number"
                        className="w-full px-0 py-1 text-xs font-medium font-mono bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900"
                        required
                      />
                    </div>
                  </div>
                </section>

                {/* Banking Information Section */}
                <section className="pb-4 border-b border-neutral-100 animate-card-3">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-3">
                    Banking Information
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3">
                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Account No <span className="text-rose-500">*</span></label>
                      <input
                        type="text"
                        name="current_account_no"
                        value={editFormData.current_account_no || ''}
                        onChange={handleEditInputChange}
                        inputMode="numeric"
                        pattern="[0-9]*"
                        placeholder="Enter Account Number"
                        className="w-full px-0 py-1 text-xs font-medium font-mono bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">IFSC Code <span className="text-rose-500">*</span></label>
                      <input
                        type="text"
                        name="ifsc_code"
                        value={editFormData.ifsc_code || ''}
                        onChange={handleEditInputChange}
                        className="w-full px-0 py-1 text-xs font-medium font-mono bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900 uppercase"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Branch Name <span className="text-rose-500">*</span></label>
                      <input
                        type="text"
                        name="branch_name"
                        value={editFormData.branch_name || ''}
                        onChange={handleEditInputChange}
                        className="w-full px-0 py-1 text-xs font-medium bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900 uppercase"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Payment Mode <span className="text-rose-500">*</span></label>
                      <select
                        name="payment_mode"
                        value={editFormData.payment_mode || 'Bank Transfer'}
                        onChange={handleEditInputChange}
                        className="w-full px-0 py-1 text-xs font-medium bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900 cursor-pointer"
                        required
                      >
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Cheque">Cheque</option>
                        <option value="Cash">Cash</option>
                      </select>
                    </div>

                    <div className="col-span-2">
                      <label className="block text-[10px] text-neutral-400 uppercase tracking-wider mb-0.5">Beneficiary Name</label>
                      <input
                        type="text"
                        name="beneficiary_name"
                        value={editFormData.beneficiary_name || ''}
                        onChange={handleEditInputChange}
                        className="w-full px-0 py-1 text-xs font-medium bg-transparent border-0 border-b border-neutral-200 rounded-none focus:outline-none focus:ring-0 focus:border-neutral-900 text-neutral-900 uppercase"
                      />
                    </div>
                  </div>
                </section>

                {/* Documents Section */}
                <section className="animate-card-4">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-3 flex items-center gap-1.5">
                    <Upload size={11} />
                    Documents
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {renderEditFileUpload('candidatePhoto', 'Photo', <User size={14} />)}
                    {renderEditFileUpload('aadharFront', 'Aadhar Front', <Image size={14} />)}
                    {renderEditFileUpload('aadharBack', 'Aadhar Back', <Image size={14} />)}
                    {renderEditFileUpload('panCard', 'PAN Card', <CreditCard size={14} />)}
                    {renderEditFileUpload('bankPassbook', 'Passbook', <BookOpen size={14} />)}
                    {renderEditFileUpload('resume', 'Resume', <FileText size={14} />)}
                  </div>
                </section>
              </div>

              {/* Footer removed so Edit panel matches Details panel */}
            </div>
          )}
        </div>
      </div>

      {/* Details Slide Panel - Right to Left */}
      <div className={`fixed inset-0 overflow-hidden z-50 ${showDetailsModal ? 'pointer-events-auto' : 'pointer-events-none'}`}>
        {/* Overlay */}
        <div
          className={`absolute inset-0 bg-neutral-900/25 transition-opacity duration-300 ${showDetailsModal ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => {
            setShowDetailsModal(false)
            setSelectedEmployee(null)
          }}
        />

        {/* Slide Panel */}
        <div className={`absolute inset-y-0 right-0 max-w-3xl w-full bg-white border-l border-neutral-200 transform transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${showDetailsModal ? 'translate-x-0' : 'translate-x-full'}`}>
          {selectedEmployee && (
            <div key={selectedEmployee.id} className="h-full flex flex-col">
              {/* Compact Editorial Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 bg-white">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() => {
                      setShowDetailsModal(false)
                      setSelectedEmployee(null)
                    }}
                    className="p-1.5 hover:bg-neutral-100 text-neutral-500 hover:text-neutral-900 rounded-md transition-colors cursor-pointer"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  {selectedEmployee.candidate_photo ? (
                    <img
                      src={selectedEmployee.candidate_photo}
                      alt={selectedEmployee.name_as_per_aadhar}
                      className="w-10 h-10 rounded-full object-cover border border-neutral-200 shrink-0"
                    />
                  ) : (
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm shrink-0 ${getAvatarColor(selectedEmployee.name_as_per_aadhar)}`}>
                      {selectedEmployee.name_as_per_aadhar?.charAt(0).toUpperCase() || '?'}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-base text-neutral-900 truncate">{selectedEmployee.name_as_per_aadhar}</h3>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border shrink-0 ${
                        (selectedEmployee.status || 'Active') === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        selectedEmployee.status === 'Inactive' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                        'bg-rose-50 text-rose-700 border-rose-200'
                      }`}>
                        Status: {selectedEmployee.status || 'Active'}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-500 truncate">
                      {selectedEmployee.designation || 'Employee'} • {selectedEmployee.joining_place || '-'} • <span className="font-mono">{selectedEmployee.employee_id}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => {
                      const emp = selectedEmployee
                      setShowDetailsModal(false)
                      openEditPanel(emp)
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-md bg-neutral-900 hover:bg-neutral-800 text-white transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Edit size={12} />
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      setShowDetailsModal(false)
                      setSelectedEmployee(null)
                    }}
                    className="p-1.5 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 rounded-md transition-colors cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Compact Borderless Content */}
              <div className="flex-1 overflow-y-auto bg-white px-6 py-5 space-y-5 scrollbar-thin">
                {/* Personal Information */}
                <section className="pb-4 border-b border-neutral-100 animate-card-1">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-3">
                    Personal Information
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3">
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Full Name</p>
                      <p className="text-xs font-medium text-neutral-900 mt-0.5">{selectedEmployee.name_as_per_aadhar || '--'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Father&apos;s Name</p>
                      <p className="text-xs font-medium text-neutral-900 mt-0.5">{selectedEmployee.father_name || '--'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Date of Birth</p>
                      <p className="text-xs font-medium text-neutral-900 font-mono mt-0.5">{selectedEmployee.dob || '--'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Gender</p>
                      <p className="text-xs font-medium text-neutral-900 mt-0.5">{selectedEmployee.gender || '--'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Mobile No</p>
                      <p className="text-xs font-medium text-neutral-900 font-mono mt-0.5">{selectedEmployee.mobile_no || '--'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Family Mobile</p>
                      <p className="text-xs font-medium text-neutral-900 font-mono mt-0.5">{selectedEmployee.family_mobile_no || '--'}</p>
                    </div>
                    <div className="col-span-2 sm:col-span-3">
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Email</p>
                      <p className="text-xs font-medium text-neutral-900 mt-0.5">{selectedEmployee.candidate_email || '--'}</p>
                    </div>
                  </div>
                </section>

                {/* Employment Information */}
                <section className="pb-4 border-b border-neutral-100 animate-card-2">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-3">
                    Employment Information
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3">
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Date of Joining</p>
                      <p className="text-xs font-medium text-neutral-900 font-mono mt-0.5">{selectedEmployee.date_of_joining || '--'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Work Location</p>
                      <p className="text-xs font-medium text-neutral-900 mt-0.5">{selectedEmployee.joining_place || '--'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Designation</p>
                      <p className="text-xs font-medium text-neutral-900 mt-0.5">{selectedEmployee.designation || '--'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Shop Name</p>
                      <p className="text-xs font-medium text-neutral-900 mt-0.5">{selectedEmployee.joining_company_name || '--'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Monthly Salary</p>
                      <p className="text-xs font-semibold text-emerald-700 font-mono mt-0.5">
                        {selectedEmployee.salary ? `₹${selectedEmployee.salary.toLocaleString()}` : '--'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Attendance Mode</p>
                      <p className="text-xs font-medium text-neutral-900 mt-0.5">{selectedEmployee.mode_of_attendance || '--'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Aadhar No</p>
                      <p className="text-xs font-medium text-neutral-900 font-mono mt-0.5">{selectedEmployee.aadhar_no || '--'}</p>
                    </div>
                  </div>
                </section>

                {/* Banking Information */}
                <section className="pb-4 border-b border-neutral-100 animate-card-3">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-3">
                    Banking Information
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3">
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Account No</p>
                      <p className="text-xs font-medium text-neutral-900 font-mono mt-0.5">{selectedEmployee.current_account_no || '--'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">IFSC Code</p>
                      <p className="text-xs font-medium text-neutral-900 font-mono mt-0.5">{selectedEmployee.ifsc_code || '--'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Branch Name</p>
                      <p className="text-xs font-medium text-neutral-900 mt-0.5">{selectedEmployee.branch_name || '--'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Payment Mode</p>
                      <p className="text-xs font-medium text-neutral-900 mt-0.5">{selectedEmployee.payment_mode || '--'}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-[10px] text-neutral-400 uppercase tracking-wider">Beneficiary Name</p>
                      <p className="text-xs font-medium text-neutral-900 mt-0.5">{selectedEmployee.beneficiary_name || '--'}</p>
                    </div>
                  </div>
                </section>

                {/* Documents */}
                <section className="animate-card-4">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-3">
                    Documents
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { url: selectedEmployee.candidate_photo, label: 'Employee Photo', icon: User },
                      { url: selectedEmployee.aadhar_front_image, label: 'Aadhar Front', icon: Image },
                      { url: selectedEmployee.aadhar_back_image, label: 'Aadhar Back', icon: Image },
                      { url: selectedEmployee.pan_card_image, label: 'PAN Card', icon: CreditCard },
                      { url: selectedEmployee.bank_passbook_image, label: 'Bank Passbook', icon: BookOpen },
                      { url: selectedEmployee.resume_url, label: 'Resume', icon: FileText },
                    ].filter(d => Boolean(d.url)).map(doc => {
                      const DocIcon = doc.icon
                      return (
                        <a
                          key={doc.label}
                          href={doc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#f8f9fa] hover:bg-neutral-100 text-neutral-700 hover:text-neutral-900 transition-colors text-xs font-medium"
                        >
                          <DocIcon size={13} className="text-neutral-500" />
                          <span>{doc.label}</span>
                          <ExternalLink size={11} className="text-neutral-400" />
                        </a>
                      )
                    })}
                    {!(selectedEmployee.candidate_photo || selectedEmployee.aadhar_front_image || selectedEmployee.aadhar_back_image || selectedEmployee.pan_card_image || selectedEmployee.bank_passbook_image || selectedEmployee.resume_url) && (
                      <p className="text-xs text-neutral-400 py-2">No documents uploaded</p>
                    )}
                  </div>
                </section>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Joining Shop Modal popup */}
      {showJoiningShopModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4">
          <div className="bg-white border border-slate-200 w-full max-w-4xl rounded-xl overflow-hidden relative max-h-[90vh] flex flex-col">
            {/* Modal Header/Title and Close Button */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Building2 size={18} className="text-indigo-600" />
                Configure Shops
              </h2>
              <button
                onClick={() => {
                  setShowJoiningShopModal(false)
                  fetchJoiningCompanies() // Refresh company options in parent component dropdown
                }}
                className="text-slate-400 hover:text-slate-700 p-1.5 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="overflow-y-auto p-4 scrollbar-thin bg-white">
              <JoiningCompany />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}