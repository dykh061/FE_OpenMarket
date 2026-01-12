// src/controllers/address.controller.js

const { withApi } = require("../helper/apiClient");

function toInternalPath(maybeUrlOrPath) {
  if (!maybeUrlOrPath || typeof maybeUrlOrPath !== "string") return null;

  const value = maybeUrlOrPath.trim();
  if (!value) return null;

  // Only allow internal relative paths to prevent open redirect.
  // Examples allowed: /dashboard/addresses, /checkout?step=address
  if (!value.startsWith("/")) return null;
  if (value.startsWith("//")) return null;
  if (value.includes("://")) return null;

  return value;
}

function getReturnTo(req) {
  const fromBody =
    toInternalPath(req.body?.return_to) ||
    toInternalPath(req.body?.redirect_to) ||
    toInternalPath(req.body?.redirect);

  if (fromBody) return fromBody;

  const fromQuery =
    toInternalPath(req.query?.return_to) ||
    toInternalPath(req.query?.redirect_to) ||
    toInternalPath(req.query?.redirect);

  if (fromQuery) return fromQuery;

  const referer = req.headers?.referer;
  if (typeof referer === "string" && referer) {
    try {
      const url = new URL(referer);
      const internal = toInternalPath(`${url.pathname}${url.search || ""}`);
      if (internal) return internal;
    } catch {
      // ignore invalid referer
    }
  }

  return "/dashboard/addresses";
}

exports.create = withApi(
  async (req, res, api) => {
    const returnTo = getReturnTo(req);

    const address = String(req.body?.address || "").trim();
    const city = String(req.body?.city || "").trim();

    await api.post("/address", {
      body: {
        address,
        city,
      },
    });

    res.redirect(returnTo);
  },
  {
    onError: (err, req, res) => {
      console.error("ADDRESS CREATE ERROR:", err?.message || err);
      if (res.headersSent) return;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể tạo địa chỉ. Vui lòng thử lại.";
      res.redirect(getReturnTo(req) + "?error=" + encodeURIComponent(errMsg));
    },
  }
);

exports.update = withApi(
  async (req, res, api) => {
    const returnTo = getReturnTo(req);
    const { id } = req.params;

    const body = {};

    if (req.body?.address !== undefined) {
      body.address = String(req.body.address || "").trim();
    }

    if (req.body?.city !== undefined) {
      body.city = String(req.body.city || "").trim();
    }

    if (req.body?.status !== undefined && req.body.status !== "") {
      const status = Number(req.body.status);
      if (!Number.isNaN(status)) body.status = status;
    }

    await api.patch(`/address/${id}`, { body });

    res.redirect(returnTo);
  },
  {
    onError: (err, req, res) => {
      console.error("ADDRESS UPDATE ERROR:", err?.message || err);
      if (res.headersSent) return;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể cập nhật địa chỉ. Vui lòng thử lại.";
      res.redirect(getReturnTo(req) + "?error=" + encodeURIComponent(errMsg));
    },
  }
);

exports.remove = withApi(
  async (req, res, api) => {
    const returnTo = getReturnTo(req);
    const { id } = req.params;

    await api.delete(`/address/${id}`);

    res.redirect(returnTo);
  },
  {
    onError: (err, req, res) => {
      console.error("ADDRESS DELETE ERROR:", err?.message || err);
      if (res.headersSent) return;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể xóa địa chỉ. Vui lòng thử lại.";
      res.redirect(getReturnTo(req) + "?error=" + encodeURIComponent(errMsg));
    },
  }
);
