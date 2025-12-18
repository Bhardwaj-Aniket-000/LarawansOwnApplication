import { useState, useEffect, useRef } from "react";
import {
  Filter,
  Download,
  Search,
  Plus,
  Trash2,
  CheckSquare,
  Square,
  Phone,
  Calendar,
  Edit,
  Eye,
  ChevronDown,
  ArrowLeft,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import PageContainer from "../components/layout/PageContainer";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import Input from "../components/ui/Input";
import Select from "../components/ui/Select";
import Checkbox from "../components/ui/Checkbox";
import Modal from "../components/ui/Modal";
import FloatingActionButton from "../components/layout/FloatingActionButton";
import LeadCard from "../components/leads/LeadCard";
import EmptyState from "../components/ui/EmptyState";
import ImportCSV from "../components/leads/ImportCSV";
import {
  subscribeToAllLeadsIncludingCallStatus,
  deleteLead,
  updateLead,
} from "../services/leadsService";
import { useToast } from "../hooks/useToast";

const LeadsByCallStatus = () => {
  const navigate = useNavigate();
  const { callStatus } = useParams();
  const { success, error: showError } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLeads, setSelectedLeads] = useState(new Set());
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const dropdownRefs = useRef({});

  // Redirect if no callStatus parameter
  useEffect(() => {
    if (!callStatus || callStatus.trim() === "") {
      navigate("/dashboard");
    }
  }, [callStatus, navigate]);

  // Fetch leads from Firebase with real-time updates (including those with call_status)
  useEffect(() => {
    if (!callStatus) return;

    const filters = statusFilter ? { status: statusFilter } : {};

    const unsubscribe = subscribeToAllLeadsIncludingCallStatus((leadsData) => {
      // Convert Firestore timestamps to ISO strings for compatibility
      let processedLeads = leadsData.map((lead) => ({
        ...lead,
        createdAt:
          lead.createdAt?.toDate?.()?.toISOString() ||
          lead.createdAt ||
          new Date().toISOString(),
        updatedAt:
          lead.updatedAt?.toDate?.()?.toISOString() ||
          lead.updatedAt ||
          new Date().toISOString(),
      }));

      // Filter by call status from URL parameter
      processedLeads = processedLeads.filter(
        (lead) => lead.callStatus === callStatus
      );

      // Filter for "active" status (interested or scheduled) if needed
      if (statusFilter === "active") {
        processedLeads = processedLeads.filter(
          (lead) => lead.status === "interested" || lead.status === "scheduled"
        );
      }

      setLeads(processedLeads);
      setLoading(false);
    }, filters);

    return () => unsubscribe();
  }, [statusFilter, callStatus]);

  const statusOptions = [
    { value: "", label: "All Status" },
    { value: "new", label: "New" },
    { value: "active", label: "Active" },
    { value: "interested", label: "Interested" },
    { value: "scheduled", label: "Scheduled" },
    { value: "converted", label: "Converted" },
    { value: "rejected", label: "Rejected" },
  ];

  const filteredLeads = Array.isArray(leads)
    ? leads.filter((lead) => {
        const matchesSearch =
          !searchTerm ||
          lead.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          lead.phone?.includes(searchTerm) ||
          lead.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          lead.company?.toLowerCase().includes(searchTerm.toLowerCase());

        return matchesSearch;
      })
    : [];

  const sortedLeads =
    Array.isArray(filteredLeads) && filteredLeads.length > 0
      ? [...filteredLeads].sort((a, b) => {
          return new Date(b.createdAt) - new Date(a.createdAt);
        })
      : [];

  const handleSelectAll = () => {
    if (!sortedLeads || sortedLeads.length === 0) return;
    if (selectedLeads.size === sortedLeads.length) {
      setSelectedLeads(new Set());
    } else {
      setSelectedLeads(new Set(sortedLeads.map((lead) => lead.id)));
    }
  };

  const handleSelectLead = (leadId) => {
    const newSelected = new Set(selectedLeads);
    if (newSelected.has(leadId)) {
      newSelected.delete(leadId);
    } else {
      newSelected.add(leadId);
    }
    setSelectedLeads(newSelected);
  };

  const handleBulkDelete = async () => {
    if (selectedLeads.size === 0) return;

    setIsDeleting(true);
    try {
      const deletePromises = Array.from(selectedLeads).map((leadId) =>
        deleteLead(leadId)
      );
      await Promise.all(deletePromises);
      success(
        `Successfully deleted ${selectedLeads.size} lead${
          selectedLeads.size > 1 ? "s" : ""
        }`
      );
      setSelectedLeads(new Set());
      setShowDeleteModal(false);
    } catch (error) {
      console.error("Error deleting leads:", error);
      showError("Failed to delete some leads. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCallStatusUpdate = async (leadId, statusValue, statusLabel) => {
    try {
      let newLeadStatus = leads.find((l) => l.id === leadId)?.status || "new";
      if (statusValue === "interested") {
        newLeadStatus = "interested";
      } else if (statusValue === "not_interested") {
        newLeadStatus = "rejected";
      } else if (
        ["call_back", "no_answer", "busy", "switch_off"].includes(statusValue)
      ) {
        newLeadStatus = "scheduled";
      }

      await updateLead(leadId, {
        callStatus: statusLabel,
        status: newLeadStatus,
        lastCallDate: new Date().toISOString(),
      });
      success(`Call status updated to ${statusLabel}`);
      setOpenDropdownId(null);
    } catch (error) {
      console.error("Error updating call status:", error);
      showError("Failed to update call status");
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (openDropdownId && dropdownRefs.current[openDropdownId]) {
        if (!dropdownRefs.current[openDropdownId].contains(event.target)) {
          setOpenDropdownId(null);
        }
      }
    };

    if (openDropdownId) {
      // Prevent body scroll when dropdown is open
      document.body.style.overflow = "hidden";
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.body.style.overflow = "unset";
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [openDropdownId]);

  const exportToCSV = () => {
    if (!sortedLeads || sortedLeads.length === 0) {
      showError("No leads to export");
      return;
    }

    const headers = [
      "Name",
      "Phone",
      "Email",
      "Company",
      "Status",
      "Call Status",
      "Date Added",
    ];
    const csvData = sortedLeads.map((lead) => [
      lead.name || "",
      lead.phone || "",
      lead.email || "",
      lead.company || "",
      lead.status || "",
      lead.callStatus || "",
      new Date(lead.createdAt).toLocaleDateString("en-IN"),
    ]);

    const csvContent = [
      headers.join(","),
      ...csvData.map((row) =>
        row.map((cell) => `"${cell.toString().replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `leads_${callStatus}_${new Date().toISOString().split("T")[0]}.csv`
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    success("Leads exported successfully");
  };

  const getCallStatusColor = (status) => {
    switch (status) {
      case "Interested":
        return "bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-500";
      case "Not Interested":
        return "bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-500";
      case "No Answer":
        return "bg-gray-100 dark:bg-gray-900/20 text-gray-700 dark:text-gray-300 border-gray-500";
      case "Call Back":
        return "bg-yellow-100 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300 border-yellow-500";
      case "Busy":
        return "bg-orange-100 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300 border-orange-500";
      case "Switch Off":
        return "bg-purple-100 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 border-purple-500";
      default:
        return "bg-gray-100 dark:bg-gray-900/20 text-gray-700 dark:text-gray-300 border-gray-500";
    }
  };

  if (loading || !callStatus) {
    return (
      <PageContainer title="Leads" subtitle="Loading...">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </PageContainer>
    );
  }

  return (
    <>
      <PageContainer
        title={`${callStatus} Leads`}
        subtitle={`Showing all leads with ${callStatus} call status`}
      >
        <div className="space-y-6 pb-24">
          {/* Back Button */}
          <Button
            variant="outline"
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2"
          >
            <ArrowLeft size={16} />
            Back to Dashboard
          </Button>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className={`p-4 border-2 ${getCallStatusColor(callStatus)}`}>
              <div className="text-center">
                <p className="text-sm font-medium mb-1">{callStatus}</p>
                <p className="text-3xl font-bold">{sortedLeads?.length || 0}</p>
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-center">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                  New
                </p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {sortedLeads?.filter((l) => l.status === "new").length || 0}
                </p>
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-center">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                  Interested
                </p>
                <p className="text-3xl font-bold text-green-600 dark:text-green-400">
                  {sortedLeads?.filter((l) => l.status === "interested")
                    .length || 0}
                </p>
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-center">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                  Converted
                </p>
                <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                  {sortedLeads?.filter((l) => l.status === "converted")
                    .length || 0}
                </p>
              </div>
            </Card>
          </div>

          {/* Filters and Actions */}
          <Card>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <Input
                  icon={<Search />}
                  placeholder="Search leads..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="w-full sm:w-48">
                <Select
                  icon={<Filter />}
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  options={statusOptions}
                />
              </div>
              <Button
                variant="outline"
                onClick={exportToCSV}
                disabled={!sortedLeads || sortedLeads.length === 0}
              >
                <Download size={16} />
                <span className="hidden sm:inline ml-2">Export</span>
              </Button>
              {selectedLeads.size > 0 && (
                <Button
                  variant="danger"
                  onClick={() => setShowDeleteModal(true)}
                >
                  <Trash2 size={16} />
                  <span className="hidden sm:inline ml-2">
                    Delete ({selectedLeads.size})
                  </span>
                </Button>
              )}
            </div>
          </Card>

          {/* Leads List */}
          {sortedLeads.length === 0 ? (
            <EmptyState
              icon={Phone}
              title={`No ${callStatus} leads found`}
              description="No leads match your current filters."
              action={{
                label: "View All Leads",
                onClick: () => navigate("/leads"),
              }}
            />
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden lg:block">
                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-visible">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-900">
                      <tr>
                        <th className="px-4 py-3 text-left">
                          <Checkbox
                            checked={
                              sortedLeads?.length > 0 &&
                              selectedLeads.size === sortedLeads.length
                            }
                            onChange={handleSelectAll}
                          />
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Phone
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Name
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Call Status
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Date Added
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {sortedLeads?.map((lead) => (
                        <tr
                          key={lead.id}
                          className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                          style={{
                            position:
                              openDropdownId === lead.id
                                ? "relative"
                                : "static",
                            zIndex: openDropdownId === lead.id ? 50 : "auto",
                          }}
                          onClick={() => navigate(`/leads/${lead.id}`)}
                        >
                          <td
                            className="px-4 py-4"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Checkbox
                              checked={selectedLeads.has(lead.id)}
                              onChange={() => handleSelectLead(lead.id)}
                            />
                          </td>
                          <td className="px-4 py-4 text-sm font-medium text-gray-900 dark:text-white">
                            {lead.phone}
                          </td>
                          <td className="px-4 py-4 text-sm text-gray-900 dark:text-white">
                            {lead.name || "N/A"}
                          </td>
                          <td className="px-4 py-4">
                            <Badge status={lead.status} />
                          </td>
                          <td
                            className="px-4 py-4 relative"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div
                              ref={(el) => (dropdownRefs.current[lead.id] = el)}
                              className="relative"
                            >
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenDropdownId(
                                    openDropdownId === lead.id ? null : lead.id
                                  );
                                }}
                                className="flex items-center justify-between gap-2 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors text-sm font-medium w-full max-w-[160px]"
                              >
                                <span className="truncate text-left flex-1">
                                  {lead.callStatus || "Select Status"}
                                </span>
                                <ChevronDown
                                  size={14}
                                  className={`transition-transform flex-shrink-0 ${
                                    openDropdownId === lead.id
                                      ? "rotate-180"
                                      : ""
                                  }`}
                                />
                              </button>

                              {openDropdownId === lead.id && (
                                <div className="absolute left-0 top-full mt-1 bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 rounded-lg shadow-2xl z-[9999] w-[180px] max-h-80 overflow-y-auto">
                                  {[
                                    {
                                      value: "interested",
                                      label: "Interested",
                                    },
                                    {
                                      value: "not_interested",
                                      label: "Not Interested",
                                    },
                                    { value: "no_answer", label: "No Answer" },
                                    { value: "call_back", label: "Call Back" },
                                    { value: "busy", label: "Busy" },
                                    {
                                      value: "switch_off",
                                      label: "Switch Off",
                                    },
                                  ].map((status) => (
                                    <button
                                      key={status.value}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleCallStatusUpdate(
                                          lead.id,
                                          status.value,
                                          status.label
                                        );
                                      }}
                                      className="w-full px-3 py-2.5 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-900 dark:text-white transition-colors border-b border-gray-100 dark:border-gray-700 last:border-0"
                                    >
                                      {status.label}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-4 text-sm text-gray-500 dark:text-gray-400">
                            {new Date(lead.createdAt).toLocaleDateString(
                              "en-IN"
                            )}
                          </td>
                          <td
                            className="px-4 py-4"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => navigate(`/leads/${lead.id}`)}
                              >
                                <Eye size={16} />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  navigate(`/leads/${lead.id}/edit`)
                                }
                              >
                                <Edit size={16} />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile Card View */}
              <div className="lg:hidden space-y-4">
                {sortedLeads?.map((lead) => (
                  <LeadCard
                    key={lead.id}
                    lead={lead}
                    isSelected={selectedLeads.has(lead.id)}
                    onSelect={() => handleSelectLead(lead.id)}
                    onClick={() => navigate(`/leads/${lead.id}`)}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </PageContainer>

      {/* Floating Action Button */}
      <FloatingActionButton onClick={() => navigate("/leads/new")} />

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete Leads"
      >
        <div className="space-y-4">
          <p className="text-gray-600 dark:text-gray-400">
            Are you sure you want to delete {selectedLeads.size} lead
            {selectedLeads.size > 1 ? "s" : ""}? This action cannot be undone.
          </p>
          <div className="flex gap-3 justify-end">
            <Button
              variant="outline"
              onClick={() => setShowDeleteModal(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleBulkDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default LeadsByCallStatus;
