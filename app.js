(function () {
  var CFG = window.PAYTM_CONFIG;
  var db = null;

  // Paytm Refresh / Loading Splash
  window.addEventListener("load", function () {
    setTimeout(function () {
      var preloader = document.getElementById("paytmPreloader");
      if (preloader) preloader.classList.add("fade-out");
    }, 550);
  });

  async function initDB() {
    if (!CFG.isFirebaseConfigured()) return null;
    if (db) return db;
    var appMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
    var fsMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
    var app = appMod.initializeApp(CFG.firebaseConfig);
    db = fsMod.getFirestore(app);
    return db;
  }

  // Mobile Navigation
  var mobileMenuBtn = document.getElementById("mobileMenuBtn");
  var mobileNav = document.getElementById("mobileNav");
  if (mobileMenuBtn && mobileNav) {
    mobileMenuBtn.addEventListener("click", function () {
      mobileNav.classList.toggle("open");
    });
  }

  // Product & Dynamic Plan Selection Helper
  var serviceSelect = document.getElementById("serviceSelect");
  var planSelect = document.getElementById("planSelect");
  var unlocked499 = false;

  var PLANS_BY_SERVICE = {
    Soundbox: [
      "₹199 Plan (Mandatory ≥ 600 Transactions/mo • ₹25 SIM)",
      "₹699 Lifetime Plan (0 Target • ₹49/mo SIM)",
      "₹999 Lifetime Plan (0 Target • ₹25/mo SIM)",
      "₹1,999 Lifetime Plan (0 Target • ₹0 SIM)"
    ],
    "Free QR": [
      "New User — ₹0 (Completely Free QR)",
      "Old User — ₹25 (QR Sticker Only)",
      "Old User — ₹50 (QR with Plastic Stand)"
    ],
    "EDC Machine": [
      "Paytm Pocket / Mini EDC — ₹2,200 Total (Incl. 18% GST)",
      "Paytm Smart Android POS (Printer) — ₹4,200 Total (Incl. 18% GST)",
      "Monthly Rental Plan — ₹350–₹599/month (+ 18% GST)"
    ]
  };

  function populatePlans(preselectValue) {
    var service = serviceSelect.value;
    var options = (PLANS_BY_SERVICE[service] || []).slice();
    if (service === "Soundbox" && unlocked499) {
      options.splice(1, 0, "₹499 Special Offer Plan (Mandatory ≥ 200 Transactions/mo • ₹25 SIM)");
    }
    planSelect.innerHTML = options
      .map(function (p) {
        return '<option value="' + p + '">' + p + "</option>";
      })
      .join("");

    if (preselectValue && options.indexOf(preselectValue) !== -1) {
      planSelect.value = preselectValue;
    } else if (service === "Soundbox") {
      planSelect.value = options[2] || options[0];
    }
  }

  serviceSelect.addEventListener("change", function () {
    populatePlans();
  });
  populatePlans();

  window.selectProductAndScroll = function (productName) {
    serviceSelect.value = productName;
    populatePlans();
    document.getElementById("apply-form").scrollIntoView({ behavior: "smooth" });
  };

  // Interactive Plan Cards & Service Cards Selection
  document.querySelectorAll(".plan-card").forEach(function (card) {
    card.addEventListener("click", function (e) {
      if (card.classList.contains("special-locked")) {
        document.getElementById("offerPhoneInput").focus();
        return;
      }
      document.querySelectorAll(".plan-card").forEach(function (c) {
        c.classList.remove("active-plan", "popular-plan");
      });
      card.classList.add("active-plan");

      var btn = card.querySelector(".select-plan-btn");
      if (btn) {
        var planName = btn.getAttribute("data-plan-name");
        serviceSelect.value = "Soundbox";
        if (planName.indexOf("499") !== -1) unlocked499 = true;
        populatePlans(planName);
        if (!Array.from(planSelect.options).some(function (o) { return o.value === planName; })) {
          planSelect.add(new Option(planName, planName));
          planSelect.value = planName;
        }
      }
    });
  });

  document.querySelectorAll(".service-card").forEach(function (card) {
    card.addEventListener("click", function () {
      document.querySelectorAll(".service-card").forEach(function (c) {
        c.classList.remove("active-service", "featured");
      });
      card.classList.add("active-service");
      var title = (card.querySelector("h3") && card.querySelector("h3").textContent) || "";
      if (title.indexOf("Free QR") !== -1) {
        serviceSelect.value = "Free QR";
        populatePlans();
      } else if (title.indexOf("EDC") !== -1) {
        serviceSelect.value = "EDC Machine";
        populatePlans();
      } else {
        serviceSelect.value = "Soundbox";
        populatePlans();
      }
    });
  });

  // Select Plan Buttons in Soundbox section (scroll to form)
  document.querySelectorAll(".select-plan-btn").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var card = btn.closest(".plan-card");
      if (card) card.click();
      document.getElementById("apply-form").scrollIntoView({ behavior: "smooth" });
    });
  });

  // 499 Old User Offer Checker
  var offerPhoneInput = document.getElementById("offerPhoneInput");
  var checkOfferBtn = document.getElementById("checkOfferBtn");
  var offerResultMsg = document.getElementById("offerResultMsg");
  var plan499Card = document.getElementById("plan499Card");
  var plan499Overlay = document.getElementById("plan499Overlay");
  var select499Btn = document.getElementById("select499Btn");

  checkOfferBtn.addEventListener("click", function () {
    var phone = offerPhoneInput.value.trim();
    if (!/^[6-9]\d{9}$/.test(phone)) {
      offerResultMsg.textContent = "Please enter a valid 10-digit Indian mobile number.";
      offerResultMsg.className = "offer-result error";
      offerResultMsg.classList.remove("hidden");
      return;
    }

    var lastDigit = parseInt(phone[phone.length - 1], 10);
    var isEligible = lastDigit % 2 === 0;

    if (isEligible) {
      unlocked499 = true;
      if (serviceSelect.value === "Soundbox") populatePlans();
      offerResultMsg.innerHTML =
        '<i class="fa-solid fa-circle-check"></i> Offer Unlocked! ₹499 Plan (Mandatory ≥ 200 Transactions/mo, ₹25 SIM) is available for ' +
        phone +
        ".";
      offerResultMsg.className = "offer-result success";
      offerResultMsg.classList.remove("hidden");
      plan499Card.classList.remove("special-locked");
      plan499Overlay.classList.add("hidden");
      select499Btn.disabled = false;
      document.getElementById("merchantPhone").value = phone;
    } else {
      unlocked499 = false;
      if (serviceSelect.value === "Soundbox") populatePlans();
      offerResultMsg.innerHTML =
        '<i class="fa-solid fa-circle-info"></i> ₹499 Old-User offer is not active on ' +
        phone +
        ". You can choose ₹199 or Lifetime Plans (₹699+).";
      offerResultMsg.className = "offer-result error";
      offerResultMsg.classList.remove("hidden");
      plan499Card.classList.add("special-locked");
      plan499Overlay.classList.remove("hidden");
      select499Btn.disabled = true;
    }
  });

  // Location Tabs (GPS vs Manual)
  var tabGpsBtn = document.getElementById("tabGpsBtn");
  var tabManualBtn = document.getElementById("tabManualBtn");
  var gpsPanel = document.getElementById("gpsPanel");
  var manualPanel = document.getElementById("manualPanel");
  var locationMode = "gps";

  tabGpsBtn.addEventListener("click", function () {
    locationMode = "gps";
    tabGpsBtn.classList.add("active");
    tabManualBtn.classList.remove("active");
    gpsPanel.classList.remove("hidden");
    manualPanel.classList.add("hidden");
  });

  tabManualBtn.addEventListener("click", function () {
    locationMode = "manual";
    tabManualBtn.classList.add("active");
    tabGpsBtn.classList.remove("active");
    manualPanel.classList.remove("hidden");
    gpsPanel.classList.add("hidden");
  });

  // GPS Detection
  var detectGpsBtn = document.getElementById("detectGpsBtn");
  var gpsStatus = document.getElementById("gpsStatus");
  var gpsLat = document.getElementById("gpsLat");
  var gpsLng = document.getElementById("gpsLng");

  detectGpsBtn.addEventListener("click", function () {
    if (!navigator.geolocation) {
      gpsStatus.textContent = "GPS not supported on this browser. Please switch to Manual Address.";
      return;
    }
    gpsStatus.textContent = "Detecting exact shop location...";
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        var lat = pos.coords.latitude.toFixed(6);
        var lng = pos.coords.longitude.toFixed(6);
        gpsLat.value = lat;
        gpsLng.value = lng;
        gpsStatus.innerHTML =
          '<i class="fa-solid fa-check-circle"></i> Exact Location Confirmed (' + lat + ", " + lng + ")";
        gpsStatus.classList.add("captured");
      },
      function () {
        gpsStatus.textContent = "Location permission denied or unavailable. Please type address manually.";
        gpsStatus.classList.remove("captured");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });

  // Save & Fetch Applications
  async function saveApplication(record) {
    var firestore = await initDB();
    if (firestore) {
      var fsMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
      await fsMod.setDoc(fsMod.doc(firestore, CFG.COLLECTION_NAME, record.id), record);
    }
    var existing = JSON.parse(localStorage.getItem(CFG.LOCAL_STORAGE_KEY) || "[]");
    existing.unshift(record);
    localStorage.setItem(CFG.LOCAL_STORAGE_KEY, JSON.stringify(existing));
  }

  async function fetchApplicationsByPhone(phone) {
    var firestore = await initDB();
    if (firestore) {
      var fsMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
      var q = fsMod.query(
        fsMod.collection(firestore, CFG.COLLECTION_NAME),
        fsMod.where("phone", "==", phone)
      );
      var snap = await fsMod.getDocs(q);
      return snap.docs.map(function (d) {
        return d.data();
      });
    }
    var existing = JSON.parse(localStorage.getItem(CFG.LOCAL_STORAGE_KEY) || "[]");
    return existing.filter(function (item) {
      return item.phone === phone;
    });
  }

  // Form Submission
  var merchantForm = document.getElementById("merchantForm");
  var formSuccess = document.getElementById("formSuccess");
  var submittedAppId = document.getElementById("submittedAppId");
  var newApplyBtn = document.getElementById("newApplyBtn");

  // 24-Hour IP Anti-Spam Guard
  var SPAM_KEY = "paytm_spam_guard_v1";
  async function getClientIpKey() {
    try {
      var res = await fetch("https://api.ipify.org?format=json");
      var data = await res.json();
      return data.ip || "local_net";
    } catch (err) {
      return "local_net";
    }
  }

  async function isIpBlocked24h() {
    var ip = await getClientIpKey();
    var store = JSON.parse(localStorage.getItem(SPAM_KEY) || "{}");
    var rec = store[ip];
    var now = Date.now();
    if (rec && rec.blockedUntil && now < rec.blockedUntil) {
      var hrsLeft = Math.ceil((rec.blockedUntil - now) / (1000 * 60 * 60));
      return { blocked: true, ip: ip, hrsLeft: hrsLeft };
    }
    return { blocked: false, ip: ip };
  }

  function recordSubmissionForIp(ip) {
    var store = JSON.parse(localStorage.getItem(SPAM_KEY) || "{}");
    var now = Date.now();
    var rec = store[ip] || { times: [], blockedUntil: 0 };
    // Keep submissions in last 24 hours
    rec.times = (rec.times || []).filter(function (t) {
      return now - t < 24 * 60 * 60 * 1000;
    });
    rec.times.push(now);
    // More than 2 submissions triggers automatic 24-hour IP block
    if (rec.times.length > 2) {
      rec.blockedUntil = now + 24 * 60 * 60 * 1000;
    }
    store[ip] = rec;
    localStorage.setItem(SPAM_KEY, JSON.stringify(store));
  }

  merchantForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    var spamCheck = await isIpBlocked24h();
    if (spamCheck.blocked) {
      alert(
        "Spam Detected! Your IP (" +
          spamCheck.ip +
          ") is blocked for 24 hours (approx " +
          spamCheck.hrsLeft +
          "h remaining). Fake/timepass requests carry a ₹49 penalty."
      );
      return;
    }

    var phone = document.getElementById("merchantPhone").value.trim();
    if (!/^[6-9]\d{9}$/.test(phone)) {
      alert("Please enter a valid 10-digit mobile number.");
      return;
    }

    var lat = gpsLat.value.trim();
    var lng = gpsLng.value.trim();
    var manualAddress = document.getElementById("manualAddress").value.trim();
    var gpsLandmark = document.getElementById("gpsLandmark").value.trim();

    if (locationMode === "gps" && (!lat || !lng)) {
      alert("Please tap 'Confirm Exact Google Map Location' or switch to 'Type Address Manually'.");
      return;
    }
    if (locationMode === "manual" && manualAddress.length < 8) {
      alert("Please enter your complete shop address.");
      return;
    }

    var submitBtn = document.getElementById("submitBtn");
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';

    var service = serviceSelect.value;
    var plan = planSelect.value;
    var appId = "PTM-BLS-" + Math.floor(100000 + Math.random() * 900000);

    var record = {
      id: appId,
      service: service,
      plan: plan,
      name: document.getElementById("merchantName").value.trim(),
      phone: phone,
      shopName: document.getElementById("shopName").value.trim(),
      area: document.getElementById("serviceArea").value,
      docsReady: {
        aadhaar: document.getElementById("hasAadhaar").checked,
        pan: document.getElementById("hasPan").checked,
        bankAccount: document.getElementById("hasBank").checked,
        physicalShop: document.getElementById("hasShop").checked
      },
      location: {
        mode: locationMode,
        lat: lat || null,
        lng: lng || null,
        landmark: gpsLandmark || "",
        manualAddress: manualAddress || ""
      },
      status: "pending",
      agentReply: "",
      cancelReason: "",
      createdAt: new Date().toISOString()
    };

    try {
      await saveApplication(record);
      recordSubmissionForIp(spamCheck.ip);
      submittedAppId.textContent = appId;
      merchantForm.classList.add("hidden");
      formSuccess.classList.remove("hidden");
    } catch (err) {
      console.error(err);
      alert("Could not submit application. Please try again.");
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Submit Free Application';
    }
  });

  newApplyBtn.addEventListener("click", function () {
    merchantForm.reset();
    populatePlans();
    gpsLat.value = "";
    gpsLng.value = "";
    gpsStatus.textContent = "Not captured yet. Tap above while at your shop, or switch to Manual Address.";
    gpsStatus.classList.remove("captured");
    formSuccess.classList.add("hidden");
    merchantForm.classList.remove("hidden");
  });

  // Track Order & Agent Replies
  var trackPhoneInput = document.getElementById("trackPhoneInput");
  var trackBtn = document.getElementById("trackBtn");
  var trackResults = document.getElementById("trackResults");

  trackBtn.addEventListener("click", async function () {
    var phone = trackPhoneInput.value.trim();
    if (!/^[6-9]\d{9}$/.test(phone)) {
      trackResults.innerHTML = '<p style="color:#dc2626;font-weight:600;">Enter a valid 10-digit mobile number.</p>';
      return;
    }

    trackResults.innerHTML = "<p>Searching applications...</p>";
    var items = await fetchApplicationsByPhone(phone);

    if (!items.length) {
      trackResults.innerHTML = '<p style="color:#475569;">No applications found for <strong>' + phone + "</strong>.</p>";
      return;
    }

    trackResults.innerHTML = items
      .map(function (item) {
        var statusClass = "status-" + (item.status || "pending");
        var replyHtml = item.agentReply
          ? '<div class="agent-msg-box"><strong>Agent Reply:</strong> ' + item.agentReply + "</div>"
          : "";
        var cancelHtml = item.cancelReason
          ? '<div class="agent-msg-box" style="border-left-color:#dc2626;background:#fef2f2;"><strong>Cancelled Reason:</strong> ' +
            item.cancelReason +
            "</div>"
          : "";

        return (
          '<div class="track-card">' +
          '<div class="track-top">' +
          "<div><strong>" +
          item.service +
          "</strong> &bull; <span>" +
          item.plan +
          "</span>" +
          '<div style="font-size:0.8rem;color:#64748b;">ID: ' +
          item.id +
          " &bull; " +
          item.shopName +
          " (" +
          item.area +
          ")</div></div>" +
          '<span class="status-pill ' +
          statusClass +
          '">' +
          item.status +
          "</span></div>" +
          replyHtml +
          cancelHtml +
          '<div style="font-size:0.76rem;color:#64748b;margin-top:8px;">Self-cancellation is disabled. Contact agent on call for changes.</div>' +
          "</div>"
        );
      })
      .join("");
  });

  // ---------------- Live Special Offer Carousel ----------------
  var specialOfferBanner = document.getElementById("specialOfferBanner");
  var offerCarouselTrack = document.getElementById("offerCarouselTrack");
  var offerCarouselDots = document.getElementById("offerCarouselDots");
  var offerPrevBtn = document.getElementById("offerPrevBtn");
  var offerNextBtn = document.getElementById("offerNextBtn");
  var offerAutoTimer = null;

  function renderSpecialOffer(data) {
    if (offerAutoTimer) {
      clearInterval(offerAutoTimer);
      offerAutoTimer = null;
    }

    var rawList = [];
    if (data && Array.isArray(data.offers)) {
      rawList = data.offers;
    } else if (data && data.title) {
      rawList = [data];
    }

    var activeOffers = rawList.filter(function (o) {
      return o && o.active && o.title;
    });

    if (!activeOffers.length) {
      specialOfferBanner.classList.add("hidden");
      return;
    }

    offerCarouselTrack.innerHTML = activeOffers
      .map(function (offer) {
        var mediaHtml = offer.imageUrl
          ? '<div class="offer-display-media"><img src="' + offer.imageUrl + '" alt="' + offer.title + '" /></div>'
          : "";
        return (
          '<div class="offer-display-card" style="' +
          (offer.imageUrl ? "" : "grid-template-columns:1fr;") +
          '">' +
          mediaHtml +
          '<div class="offer-display-body">' +
          '<span class="offer-live-pill"><i class="fa-solid fa-bolt"></i> SPECIAL LIVE OFFER</span>' +
          "<h2>" +
          offer.title +
          "</h2>" +
          "<p>" +
          (offer.description || "") +
          "</p>" +
          '<a href="#apply-form" class="btn btn-primary btn-lg"><i class="fa-solid fa-arrow-right"></i> Apply Now</a>' +
          "</div>" +
          "</div>"
        );
      })
      .join("");

    var showControls = activeOffers.length > 1;
    offerPrevBtn.classList.toggle("hidden", !showControls);
    offerNextBtn.classList.toggle("hidden", !showControls);
    offerCarouselDots.innerHTML = showControls
      ? activeOffers
          .map(function (_, idx) {
            return '<button type="button" class="offer-dot ' + (idx === 0 ? "active" : "") + '" data-idx="' + idx + '"></button>';
          })
          .join("")
      : "";

    var currentIdx = 0;
    function scrollToOffer(idx) {
      currentIdx = (idx + activeOffers.length) % activeOffers.length;
      var cardWidth = offerCarouselTrack.clientWidth;
      offerCarouselTrack.scrollTo({ left: currentIdx * (cardWidth + 16), behavior: "smooth" });
      offerCarouselDots.querySelectorAll(".offer-dot").forEach(function (d, i) {
        d.classList.toggle("active", i === currentIdx);
      });
    }

    offerPrevBtn.onclick = function () {
      scrollToOffer(currentIdx - 1);
    };
    offerNextBtn.onclick = function () {
      scrollToOffer(currentIdx + 1);
    };
    offerCarouselDots.querySelectorAll(".offer-dot").forEach(function (dot) {
      dot.addEventListener("click", function () {
        scrollToOffer(parseInt(dot.getAttribute("data-idx"), 10));
      });
    });

    if (showControls) {
      offerAutoTimer = setInterval(function () {
        scrollToOffer(currentIdx + 1);
      }, 5000);
    }

    specialOfferBanner.classList.remove("hidden");
  }

  async function loadSpecialOffer() {
    var firestore = await initDB();
    if (firestore) {
      var fsMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
      fsMod.onSnapshot(fsMod.doc(firestore, CFG.OFFER_COLLECTION, "active_offer"), function (snap) {
        renderSpecialOffer(snap.exists() ? snap.data() : null);
      });
    } else {
      var localOffer = JSON.parse(localStorage.getItem(CFG.LOCAL_OFFER_KEY) || "null");
      renderSpecialOffer(localOffer);
    }
  }

  window.addEventListener("storage", function (e) {
    if (e.key === CFG.LOCAL_OFFER_KEY && !CFG.isFirebaseConfigured()) {
      renderSpecialOffer(JSON.parse(e.newValue || "null"));
    }
    if (e.key === CFG.LOCAL_AGENTS_KEY && !CFG.isFirebaseConfigured()) {
      renderVerifiedAgents(JSON.parse(e.newValue || "[]"));
    }
  });

  loadSpecialOffer();

  // ---------------- Side Verified Agents Circular Spotlight (Zoom In/Out Cycle) ----------------
  var verifiedAgentsSide = document.getElementById("verifiedAgentsSide");
  var verifiedAgentsList = document.getElementById("verifiedAgentsList");
  var agentCycleTimer = null;
  var activeAgentIndex = 0;

  function showSingleAnimatedAgent(agents) {
    if (!agents || !agents.length) return;
    var ag = agents[activeAgentIndex % agents.length];
    var title = ag.name + " (" + ag.empId + ")";
    if (ag.photo) {
      verifiedAgentsList.innerHTML =
        '<div class="va-avatar" title="' + title + '"><img src="' + ag.photo + '" alt="' + ag.name + '" /></div>';
    } else {
      var initials = (ag.name || "A").slice(0, 2).toUpperCase();
      verifiedAgentsList.innerHTML = '<div class="va-avatar" title="' + title + '">' + initials + "</div>";
    }
    activeAgentIndex = (activeAgentIndex + 1) % agents.length;
  }

  function renderVerifiedAgents(agents) {
    if (agentCycleTimer) {
      clearInterval(agentCycleTimer);
      agentCycleTimer = null;
    }
    if (!agents || !agents.length) {
      verifiedAgentsSide.classList.add("hidden");
      return;
    }
    activeAgentIndex = 0;
    showSingleAnimatedAgent(agents);
    verifiedAgentsSide.classList.remove("hidden");
    if (agents.length > 1) {
      agentCycleTimer = setInterval(function () {
        showSingleAnimatedAgent(agents);
      }, 3200);
    }
  }

  async function loadVerifiedAgents() {
    var firestore = await initDB();
    if (firestore) {
      var fsMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
      fsMod.onSnapshot(fsMod.collection(firestore, CFG.AGENTS_COLLECTION), function (snap) {
        var list = snap.docs.map(function (d) {
          return d.data();
        });
        renderVerifiedAgents(list);
      });
    } else {
      var localAgents = JSON.parse(localStorage.getItem(CFG.LOCAL_AGENTS_KEY) || "[]");
      renderVerifiedAgents(localAgents);
    }
  }

  loadVerifiedAgents();

  // ---------------- Viral WhatsApp & Copy Link Share ----------------
  window.shareOnWhatsApp = function () {
    var siteUrl = window.location.href.split("#")[0];
    var msg =
      "📢 *Paytm Business Partner — Balasore, Soro, Remuna, Bahanaga*\n\n" +
      "✅ *Free QR Code (₹0)*\n" +
      "🔊 *Paytm Soundbox* (₹199 se shuru & Lifetime Plans)\n" +
      "💳 *Paytm EDC Card Machine*\n\n" +
      "Agent khud aapke shop par aakar setup karega (100% Free Form). Abhi book karein:\n" +
      siteUrl;
    window.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank", "noopener");
  };

  var copySiteLinkBtn = document.getElementById("copySiteLinkBtn");
  if (copySiteLinkBtn) {
    copySiteLinkBtn.addEventListener("click", function () {
      var siteUrl = window.location.href.split("#")[0];
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(siteUrl).then(function () {
          copySiteLinkBtn.innerHTML = '<i class="fa-solid fa-check"></i> Link Copied!';
          setTimeout(function () {
            copySiteLinkBtn.innerHTML = '<i class="fa-solid fa-link"></i> Copy Link';
          }, 2200);
        });
      } else {
        prompt("Copy this website link to share:", siteUrl);
      }
    });
  }

  // ---------------- Customer Support Widget & Tickets ----------------
  var supportFab = document.getElementById("supportFab");
  var supportDrawer = document.getElementById("supportDrawer");
  var closeSupportBtn = document.getElementById("closeSupportBtn");
  var supTabNew = document.getElementById("supTabNew");
  var supTabCheck = document.getElementById("supTabCheck");
  var supNewPanel = document.getElementById("supNewPanel");
  var supCheckPanel = document.getElementById("supCheckPanel");
  var supportForm = document.getElementById("supportForm");
  var supSuccessMsg = document.getElementById("supSuccessMsg");

  supportFab.addEventListener("click", function () {
    supportDrawer.classList.toggle("hidden");
  });

  closeSupportBtn.addEventListener("click", function () {
    supportDrawer.classList.add("hidden");
  });

  supTabNew.addEventListener("click", function () {
    supTabNew.classList.add("active");
    supTabCheck.classList.remove("active");
    supNewPanel.classList.remove("hidden");
    supCheckPanel.classList.add("hidden");
  });

  supTabCheck.addEventListener("click", function () {
    supTabCheck.classList.add("active");
    supTabNew.classList.remove("active");
    supCheckPanel.classList.remove("hidden");
    supNewPanel.classList.add("hidden");
  });

  supportForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    var phone = document.getElementById("supPhone").value.trim();
    if (!/^[6-9]\d{9}$/.test(phone)) {
      alert("Enter a valid 10-digit mobile number.");
      return;
    }

    var ticket = {
      id: "TKT-" + Math.floor(10000 + Math.random() * 90000),
      name: document.getElementById("supName").value.trim(),
      phone: phone,
      email: document.getElementById("supEmail").value.trim(),
      message: document.getElementById("supMessage").value.trim(),
      status: "open",
      agentReply: "",
      createdAt: new Date().toISOString()
    };

    var firestore = await initDB();
    if (firestore) {
      var fsMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
      await fsMod.setDoc(fsMod.doc(firestore, CFG.TICKETS_COLLECTION, ticket.id), ticket);
    }
    var existing = JSON.parse(localStorage.getItem(CFG.LOCAL_TICKETS_KEY) || "[]");
    existing.unshift(ticket);
    localStorage.setItem(CFG.LOCAL_TICKETS_KEY, JSON.stringify(existing));

    supSuccessMsg.textContent = "Ticket " + ticket.id + ' sent to Agent Work! Check "Check Reply" tab for updates.';
    supSuccessMsg.classList.remove("hidden");
    supportForm.reset();
  });

  document.getElementById("supTrackBtn").addEventListener("click", async function () {
    var phone = document.getElementById("supTrackPhone").value.trim();
    var container = document.getElementById("supTrackResults");
    if (!/^[6-9]\d{9}$/.test(phone)) {
      container.innerHTML = '<p style="color:#dc2626;font-size:0.82rem;">Enter valid 10-digit number.</p>';
      return;
    }

    var tickets = [];
    var firestore = await initDB();
    if (firestore) {
      var fsMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
      var q = fsMod.query(
        fsMod.collection(firestore, CFG.TICKETS_COLLECTION),
        fsMod.where("phone", "==", phone)
      );
      var snap = await fsMod.getDocs(q);
      tickets = snap.docs.map(function (d) {
        return d.data();
      });
    } else {
      tickets = JSON.parse(localStorage.getItem(CFG.LOCAL_TICKETS_KEY) || "[]").filter(function (t) {
        return t.phone === phone;
      });
    }

    if (!tickets.length) {
      container.innerHTML = '<p style="font-size:0.82rem;color:#64748b;">No support tickets found for ' + phone + ".</p>";
      return;
    }

    container.innerHTML = tickets
      .map(function (t) {
        return (
          '<div class="sup-ticket-item">' +
          '<div style="display:flex;justify-content:space-between;margin-bottom:4px;">' +
          "<strong>" +
          t.id +
          "</strong>" +
          '<span style="text-transform:uppercase;font-size:0.72rem;font-weight:800;color:' +
          (t.status === "resolved" ? "#16a34a" : "#0284c7") +
          ';">' +
          t.status +
          "</span></div>" +
          '<div style="color:#334155;">' +
          t.message +
          "</div>" +
          (t.agentReply
            ? '<div style="margin-top:6px;padding:6px;background:#fff;border-left:3px solid #00baf2;"><strong>Agent:</strong> ' +
              t.agentReply +
              "</div>"
            : '<div style="margin-top:4px;font-size:0.75rem;color:#64748b;">Waiting for agent reply...</div>') +
          "</div>"
        );
      })
      .join("");
  });
})();
