const mechanicModel = require("../models/mechanic");
const wrapper = require("../utils/wrapper");

module.exports = {
  getAllMechanics: async (request, response) => {
    try {
      const includeInactive = request.query.include_inactive === "true";
      const mechanics = await mechanicModel.getAllMechanics(includeInactive);
      return wrapper.response(response, 200, "Berhasil mengambil daftar mekanik", mechanics);
    } catch (error) {
      console.error(error);
      return wrapper.response(response, 500, "Gagal mengambil daftar mekanik", error);
    }
  },

  getMechanicById: async (request, response) => {
    try {
      const { id } = request.params;
      const mechanic = await mechanicModel.getMechanicById(id);
      if (!mechanic) {
        return wrapper.response(response, 404, "Data mekanik tidak ditemukan");
      }
      return wrapper.response(response, 200, "Berhasil mengambil detail mekanik", mechanic);
    } catch (error) {
      console.error(error);
      return wrapper.response(response, 500, "Gagal mengambil detail mekanik", error);
    }
  },

  createMechanic: async (request, response) => {
    try {
      const { name, phone, daily_wage, commission_rate } = request.body;
      if (!name || !name.trim()) {
        return wrapper.response(response, 400, "Nama mekanik wajib diisi");
      }
      const newMechanic = await mechanicModel.createMechanic({
        name: name.trim(),
        phone: phone || "",
        daily_wage: daily_wage !== undefined ? Number(daily_wage) : 0,
        commission_rate: commission_rate !== undefined ? Number(commission_rate) : 50,
      });
      return wrapper.response(response, 201, "Mekanik baru berhasil ditambahkan", newMechanic);
    } catch (error) {
      console.error(error);
      return wrapper.response(response, 500, "Gagal menambahkan mekanik", error);
    }
  },

  updateMechanic: async (request, response) => {
    try {
      const { id } = request.params;
      const { name, phone, daily_wage, commission_rate, is_active } = request.body;

      const updatePayload = {};
      if (name !== undefined) updatePayload.name = name.trim();
      if (phone !== undefined) updatePayload.phone = phone.trim();
      if (daily_wage !== undefined) updatePayload.daily_wage = Number(daily_wage);
      if (commission_rate !== undefined) updatePayload.commission_rate = Number(commission_rate);
      if (is_active !== undefined) updatePayload.is_active = Boolean(is_active);

      const updated = await mechanicModel.updateMechanic(id, updatePayload);
      if (!updated) {
        return wrapper.response(response, 404, "Data mekanik tidak ditemukan");
      }
      return wrapper.response(response, 200, "Data mekanik berhasil diperbarui", updated);
    } catch (error) {
      console.error(error);
      return wrapper.response(response, 500, "Gagal memperbarui data mekanik", error);
    }
  },

  deleteMechanic: async (request, response) => {
    try {
      const { id } = request.params;
      const deleted = await mechanicModel.deleteMechanic(id);
      if (!deleted) {
        return wrapper.response(response, 404, "Data mekanik tidak ditemukan");
      }
      return wrapper.response(response, 200, "Mekanik berhasil dihapus", deleted);
    } catch (error) {
      console.error(error);
      return wrapper.response(response, 500, "Gagal menghapus mekanik", error);
    }
  },

  getMonthlyRecap: async (request, response) => {
    try {
      const { month, startDate, endDate } = request.query;
      const recap = await mechanicModel.getMonthlyRecap(month, startDate, endDate);
      return wrapper.response(response, 200, "Berhasil mengambil rekap jasa & gaji mekanik", recap);
    } catch (error) {
      console.error(error);
      return wrapper.response(response, 500, "Gagal mengambil rekap jasa mekanik", error);
    }
  },

  paySalary: async (request, response) => {
    try {
      const {
        mechanic_name,
        period_label = "",
        work_days = 0,
        daily_wage = 0,
        bonus = 0,
        commission_amount = 0,
        total_amount,
        payment_method = "CASH",
        date,
        notes = "",
      } = request.body;

      if (!mechanic_name || !mechanic_name.trim()) {
        return wrapper.response(response, 400, "Nama karyawan / mekanik wajib diisi");
      }

      const computedTotal =
        total_amount !== undefined && Number(total_amount) > 0
          ? Number(total_amount)
          : Number(work_days || 0) * Number(daily_wage || 0) + Number(bonus || 0) + Number(commission_amount || 0);

      if (!computedTotal || computedTotal <= 0) {
        return wrapper.response(response, 400, "Total gaji yang dibayarkan harus lebih dari Rp 0");
      }

      const transactionModel = require("../models/transaction");
      const now = date ? new Date(`${date}T12:00:00`) : new Date();
      const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "");
      const rand = Math.floor(1000 + Math.random() * 9000);
      const invoiceNumber = `EXP-${dateStr}-${rand}`;

      const parts = [];
      if (Number(work_days) > 0 && Number(daily_wage) > 0) {
        parts.push(`Harian ${work_days}hr x Rp ${Number(daily_wage).toLocaleString("id-ID")}`);
      }
      if (Number(bonus) > 0) {
        parts.push(`Bonus Rp ${Number(bonus).toLocaleString("id-ID")}`);
      }
      if (Number(commission_amount) > 0) {
        parts.push(`Komisi Jasa Rp ${Number(commission_amount).toLocaleString("id-ID")}`);
      }
      if (notes && notes.trim()) {
        parts.push(notes.trim());
      }

      const detailStr = `[GAJI] ${mechanic_name.trim()}${period_label ? ` (${period_label})` : ""}${parts.length ? ` - ${parts.join(" + ")}` : ""}`;

      const expensePayload = {
        invoice_number: invoiceNumber,
        cashier_id: request.user?.id || null,
        cashier_name: request.user?.name || request.user?.username || "Owner",
        customer_name: "Gaji Karyawan",
        customer_phone: null,
        vehicle_plate: null,
        vehicle_model: null,
        subtotal: computedTotal,
        discount: 0,
        total_amount: computedTotal,
        payment_method: payment_method || "CASH",
        cash_given: computedTotal,
        change_due: 0,
        status: "EXPENSE",
        notes: detailStr,
        created_at: now.toISOString(),
      };

      const itemPayload = [
        {
          product_id: null,
          product_name: `[PENGELUARAN] Gaji Karyawan: ${mechanic_name.trim()}`,
          brand_name: null,
          is_service: true,
          cost_price: computedTotal,
          unit_price: computedTotal,
          quantity: 1,
          subtotal: computedTotal,
        },
      ];

      const saved = await transactionModel.createTransaction(expensePayload, itemPayload);
      return wrapper.response(response, 201, "Gaji karyawan berhasil dibayarkan & otomatis tercatat ke Pengeluaran Bengkel", saved);
    } catch (error) {
      console.error("Pay salary error:", error);
      return wrapper.response(response, 500, "Gagal mencatat pembayaran gaji ke pengeluaran", error);
    }
  },

  createManualJob: async (request, response) => {
    try {
      const { service_name, price } = request.body;
      if (!service_name || !service_name.trim()) {
        return wrapper.response(response, 400, "Nama pekerjaan / jasa wajib diisi");
      }
      if (!price || Number(price) <= 0) {
        return wrapper.response(response, 400, "Tarif jasa harus lebih dari Rp 0");
      }
      const newJob = await mechanicModel.createManualServiceJob(request.body);
      return wrapper.response(response, 201, "Pekerjaan jasa mekanik berhasil dicatat", newJob);
    } catch (error) {
      console.error(error);
      return wrapper.response(response, 500, "Gagal mencatat jasa mekanik manual", error);
    }
  },

  deleteManualJob: async (request, response) => {
    try {
      const { id } = request.params;
      const transactionModel = require("../models/transaction");
      await transactionModel.deleteTransaction(id, false);
      return wrapper.response(response, 200, "Pekerjaan jasa manual berhasil dihapus");
    } catch (error) {
      console.error(error);
      return wrapper.response(response, 500, "Gagal menghapus jasa manual", error);
    }
  },
};
