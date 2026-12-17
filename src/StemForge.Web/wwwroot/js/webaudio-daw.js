/**

 * StemForge Studio — WebAudio Sample-Accurate Multitrack DAW Engine & DAG UI Controller

 * 支援 19+ 軌毫秒級同步播放、Solo/Mute 矩陣、單軌相位反轉 (Ø)、Master Null Test 反相抵消驗證、

 * 0 秒即時切換三大分離模式、單軌一鍵轉 MIDI 與 Reaper (.rpp) 工程檔下載。

 */



class StemForgeDawApp {

  constructor() {

    this.catalog = [];

    this.selectedNodes = new Set();

    this.prompts = ["violin", "brass", "flute"];

    this.selectedFile = null;

    this.currentJob = null;



    // WebAudio Multitrack Engine State

    this.audioCtx = null;

    this.masterGainNode = null;

    this.originalMixBuffer = null;

    this.nullTestInvertNode = null;

    this.isNullTestActive = false;



    this.tracks = [];

    this.isPlaying = false;

    this.startTimeCtx = 0;

    this.pauseOffsetSec = 0;

    this.durationSec = 0;

    this.activeSources = [];

    this.rafId = null;



    this.initDom();

    this.initSignalR();

    this.loadSystemStatus();

    this.loadDagCatalog();



    window.addEventListener("resize", () => {

      for (const t of this.tracks) {

        this.drawWaveform(t);

      }

    });

  }



  initDom() {

    this.dropzone = document.getElementById("dropzone");

    this.fileInput = document.getElementById("audioFileInput");

    this.selectedFileLabel = document.getElementById("selectedFileLabel");

    this.localPathInput = document.getElementById("localPathInput");



    // 🎧 音源即時試聽播放器元件

    this.audioPreviewCard = document.getElementById("audioPreviewCard");

    this.previewFileName = document.getElementById("previewFileName");

    this.previewTimeText = document.getElementById("previewTimeText");

    this.btnPreviewPlay = document.getElementById("btnPreviewPlay");

    this.previewScrubber = document.getElementById("previewScrubber");

    this.previewVolume = document.getElementById("previewVolume");

    this.previewMuteIcon = document.getElementById("previewMuteIcon");

    this.previewAudioElement = document.getElementById("previewAudioElement");

    this.currentPreviewUrl = null;

    this.isPreviewScrubbing = false;



    this.btnStartSeparate = document.getElementById("btnStartSeparate");

    this.modeSelect = document.getElementById("separationModeSelect");

    this.dagTreeContainer = document.getElementById("dagTreeContainer");

    this.selectedCountBadge = document.getElementById("selectedCountBadge");



    this.promptInput = document.getElementById("promptInput");

    this.btnAddPrompt = document.getElementById("btnAddPrompt");

    this.promptTagsContainer = document.getElementById("promptTagsContainer");



    this.btnPlayPause = document.getElementById("btnPlayPause");

    this.btnStop = document.getElementById("btnStop");

    this.btnSoloClear = document.getElementById("btnSoloClear");

    this.btnNullTest = document.getElementById("btnNullTest");

    this.masterVolumeSlider = document.getElementById("masterVolumeSlider");

    this.timelineScrubber = document.getElementById("timelineScrubber");

    this.mixerTracksContainer = document.getElementById("mixerTracksContainer");



    this.btnDownloadRpp = document.getElementById("btnDownloadRpp");

    this.btnExportZip = document.getElementById("btnExportZip");



    this.btnSelectAllTracks = document.getElementById("btnSelectAllTracks");

    this.btnClearAllTracks = document.getElementById("btnClearAllTracks");

    this.btnExportSelectedZip = document.getElementById("btnExportSelectedZip");

    this.selectedTracksCountText = document.getElementById("selectedTracksCountText");

    this.btnExportMixdownWav = document.getElementById("btnExportMixdownWav");

    this.btnExportMixdownMp3 = document.getElementById("btnExportMixdownMp3");

    this.mixdownWavCountText = document.getElementById("mixdownWavCountText");

    this.mixdownMp3CountText = document.getElementById("mixdownMp3CountText");

    this.btnOpenHistory = document.getElementById("btnOpenHistory");

    this.historyModal = document.getElementById("historyModal");

    this.btnCloseHistory = document.getElementById("btnCloseHistory");

    this.historyListContainer = document.getElementById("historyListContainer");

    this.checkedNodeIds = new Set();



    // 自訂新增音軌相關 DOM 元件

    this.btnAddCustomTrack = document.getElementById("btnAddCustomTrack");

    this.customTrackModal = document.getElementById("customTrackModal");

    this.btnCloseCustomTrack = document.getElementById("btnCloseCustomTrack");

    this.btnCancelCustomTrack = document.getElementById("btnCancelCustomTrack");

    this.btnConfirmCustomTrack = document.getElementById("btnConfirmCustomTrack");

    this.customTrackDropzone = document.getElementById("customTrackDropzone");

    this.customTrackFileInput = document.getElementById("customTrackFileInput");

    this.customTrackFileLabel = document.getElementById("customTrackFileLabel");

    this.customTrackLocalPathInput = document.getElementById("customTrackLocalPathInput");

    this.customTrackNameInput = document.getElementById("customTrackNameInput");

    this.customTrackCategorySelect = document.getElementById("customTrackCategorySelect");

    this.customTrackColorInput = document.getElementById("customTrackColorInput");

    this.selectedCustomFile = null;



    // AI 神經變調控制元件 (原調偵測 + ±6半音升降桿 + 點擊開始做 + 一鍵恢復)

    this.detectedKeyBadge = document.getElementById("detectedKeyBadge");

    this.keyOverrideSelect = document.getElementById("keyOverrideSelect");

    this.targetKeyBadge = document.getElementById("targetKeyBadge");

    this.pitchShiftSlider = document.getElementById("pitchShiftSlider");

    this.btnPitchDown = document.getElementById("btnPitchDown");

    this.btnPitchUp = document.getElementById("btnPitchUp");

    this.pitchValueLabel = document.getElementById("pitchValueLabel");

    this.btnApplyPitch = document.getElementById("btnApplyPitch");

    this.btnResetPitch = document.getElementById("btnResetPitch");



    // AI 時間軸拍速控制元件 (原速偵測 + BPM調整滑桿 + 點擊開始做 + 一鍵恢復)

    this.detectedBpmBadge = document.getElementById("detectedBpmBadge");

    this.targetBpmBadge = document.getElementById("targetBpmBadge");

    this.tempoSlider = document.getElementById("tempoSlider");

    this.btnTempoDown = document.getElementById("btnTempoDown");

    this.btnTempoUp = document.getElementById("btnTempoUp");

    this.tempoValueLabel = document.getElementById("tempoValueLabel");

    this.btnApplyTempo = document.getElementById("btnApplyTempo");

    this.btnResetTempo = document.getElementById("btnResetTempo");

    this.originalBpm = 120;

    this.currentBpm = 120;



    // ✂️ 編曲剪輯工具箱 (Pointer, Scissors, Mute)

    this.currentTool = "pointer"; // "pointer" | "scissors" | "mute"

    this.btnToolPointer = document.getElementById("btnToolPointer");

    this.btnToolDrag = document.getElementById("btnToolDrag");

    this.btnToolScissors = document.getElementById("btnToolScissors");

    this.btnToolMute = document.getElementById("btnToolMute");

    this.btnResetClips = document.getElementById("btnResetClips");



    if (this.btnToolPointer) {

      this.btnToolPointer.addEventListener("click", () => this.setToolMode("pointer"));

    }

    if (this.btnToolDrag) {

      this.btnToolDrag.addEventListener("click", () => this.setToolMode("drag"));

    }

    if (this.btnToolScissors) {

      this.btnToolScissors.addEventListener("click", () => this.setToolMode("scissors"));

    }

    if (this.btnToolMute) {

      this.btnToolMute.addEventListener("click", () => this.setToolMode("mute"));

    }

    if (this.btnResetClips) {

      this.btnResetClips.addEventListener("click", () => this.resetAllClips());

    }



    // 鍵盤快速鍵：1(選取), 2(剪刀), 3(消音), Ctrl+S(儲存)

    window.addEventListener("keydown", (e) => {

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {

        e.preventDefault();

        this.saveCurrentProject();

        return;

      }

      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

      if (e.key === "1") this.setToolMode("pointer");

      else if (e.key === "2") this.setToolMode("drag");

      else if (e.key === "3") this.setToolMode("scissors");

      else if (e.key === "4") this.setToolMode("mute");

    });



    // 💾 儲存與另存專案元件綁定

    this.btnSaveProject = document.getElementById("btnSaveProject");

    if (this.btnSaveProject) {

      this.btnSaveProject.addEventListener("click", () => this.saveCurrentProject());

    }



    this.btnSaveAsProject = document.getElementById("btnSaveAsProject");

    this.saveAsModal = document.getElementById("saveAsModal");

    this.btnCloseSaveAs = document.getElementById("btnCloseSaveAs");

    this.btnCancelSaveAs = document.getElementById("btnCancelSaveAs");

    this.btnConfirmSaveAs = document.getElementById("btnConfirmSaveAs");

    this.saveAsProjectNameInput = document.getElementById("saveAsProjectNameInput");



    if (this.btnSaveAsProject) {

      this.btnSaveAsProject.addEventListener("click", () => this.openSaveAsModal());

    }

    if (this.btnCloseSaveAs) {

      this.btnCloseSaveAs.addEventListener("click", () => this.closeSaveAsModal());

    }

    if (this.btnCancelSaveAs) {

      this.btnCancelSaveAs.addEventListener("click", () => this.closeSaveAsModal());

    }

    if (this.saveAsModal) {

      this.saveAsModal.addEventListener("click", (e) => {

        if (e.target === this.saveAsModal) this.closeSaveAsModal();

      });

    }

    if (this.btnConfirmSaveAs) {

      this.btnConfirmSaveAs.addEventListener("click", () => this.executeSaveAsProject());

    }

    if (this.saveAsProjectNameInput) {

      this.saveAsProjectNameInput.addEventListener("keydown", (e) => {

        if (e.key === "Enter") this.executeSaveAsProject();

        else if (e.key === "Escape") this.closeSaveAsModal();

      });

    }



    // 🔔 節拍器與預拍一小節元件 (Count-in & Metronome)

    this.chkCountIn = document.getElementById("chkCountIn");

    this.selCountInPickup = document.getElementById("selCountInPickup");

    this.chkMetronome = document.getElementById("chkMetronome");

    this.metroBeatIndicator = document.getElementById("metroBeatIndicator");

    this.countInTimeouts = [];

    this.metronomeInterval = null;



    if (this.selCountInPickup) {

      const savedPickup = localStorage.getItem("stemforge_countin_pickup");

      if (savedPickup !== null) {

        this.selCountInPickup.value = savedPickup;

      }

      this.selCountInPickup.addEventListener("change", () => {

        localStorage.setItem("stemforge_countin_pickup", this.selCountInPickup.value);

      });

    }



    const updateCountInUi = () => {

      if (this.selCountInPickup) {

        this.selCountInPickup.disabled = !(this.chkCountIn && this.chkCountIn.checked);

      }

      this.updateCheckedTracksCount();

    };



    if (this.chkCountIn) {

      const savedCountIn = localStorage.getItem("stemforge_countin");

      if (savedCountIn !== null) {

        this.chkCountIn.checked = savedCountIn === "true";

      }

      this.chkCountIn.addEventListener("change", () => {

        localStorage.setItem("stemforge_countin", this.chkCountIn.checked);

        updateCountInUi();

      });

      updateCountInUi();

    }



    if (this.chkMetronome) {

      const savedMetronome = localStorage.getItem("stemforge_metronome");

      if (savedMetronome !== null) {

        this.chkMetronome.checked = savedMetronome === "true";

      }

      this.chkMetronome.addEventListener("change", () => {

        localStorage.setItem("stemforge_metronome", this.chkMetronome.checked);

        if (this.isPlaying) {

          if (this.chkMetronome.checked) {

            const bpm = this.getCurrentBpm();

            this.startMetronomeScheduler(this.audioCtx.currentTime + 0.04, this.getCurrentTimeSec(), 60.0 / bpm);

          } else {

            this.clearMetronome();

          }

        }

      });

    }



    // ✂️ 自動切齊開頭靜音元件 (Auto Trim Silence)

    this.leadTrimSec = 0;

    this.btnAutoTrimSilence = document.getElementById("btnAutoTrimSilence");

    this.btnResetTrim = document.getElementById("btnResetTrim");

    this.trimSilenceModal = document.getElementById("trimSilenceModal");

    this.btnCloseTrimSilence = document.getElementById("btnCloseTrimSilence");

    this.btnCancelTrimSilence = document.getElementById("btnCancelTrimSilence");

    this.btnConfirmTrimSilence = document.getElementById("btnConfirmTrimSilence");

    this.trimDetectInfo = document.getElementById("trimDetectInfo");

    this.trimWaveformCanvas = document.getElementById("trimWaveformCanvas");

    this.btnAuditionTrim = document.getElementById("btnAuditionTrim");

    this.trimPresetButtons = document.getElementById("trimPresetButtons");

    this.trimManualInput = document.getElementById("trimManualInput");

    this.btnNudgeTrimM50 = document.getElementById("btnNudgeTrimM50");

    this.btnNudgeTrimM10 = document.getElementById("btnNudgeTrimM10");

    this.btnNudgeTrimP10 = document.getElementById("btnNudgeTrimP10");

    this.btnNudgeTrimP50 = document.getElementById("btnNudgeTrimP50");



    this.detectedOnsetSec = 0;

    this.currentTrimCutSec = 0;

    this.trimMaxViewSec = 6.0;

    this.isAuditioningTrim = false;

    this.trimAuditionSources = [];

    this.trimAuditionTimer = null;

    this.isDraggingTrim = false;



    if (this.btnAutoTrimSilence) {

      this.btnAutoTrimSilence.addEventListener("click", () => this.openTrimSilenceModal());

    }

    if (this.btnResetTrim) {

      this.btnResetTrim.addEventListener("click", () => this.applyLeadTrim(0, true));

    }

    if (this.btnCloseTrimSilence) {

      this.btnCloseTrimSilence.addEventListener("click", () => this.closeTrimSilenceModal());

    }

    if (this.btnCancelTrimSilence) {

      this.btnCancelTrimSilence.addEventListener("click", () => this.closeTrimSilenceModal());

    }

    if (this.trimSilenceModal) {

      this.trimSilenceModal.addEventListener("click", (e) => {

        if (e.target === this.trimSilenceModal) this.closeTrimSilenceModal();

      });

    }

    if (this.btnConfirmTrimSilence) {

      this.btnConfirmTrimSilence.addEventListener("click", () => this.confirmTrimSilence());

    }



    this.initTrimWaveformInteractions();

    this.initTrimPresetControls();



    // 處理中半透明變暗遮罩元件 (Busy Overlay)

    this.busyOverlay = document.getElementById("mixerBusyOverlay");

    this.busyTitle = document.getElementById("busyOverlayTitle");

    this.busySub = document.getElementById("busyOverlaySub");

    this.busyIcon = document.getElementById("busySpinnerIcon");

    this.busyFill = document.getElementById("busyOverlayFill");

    this.busyPct = document.getElementById("busyOverlayPct");



    if (this.pitchShiftSlider) {

      // 拉動時純更新數值與目標調性文字，不觸發耗時神經運算

      this.pitchShiftSlider.addEventListener("input", (e) => this.updatePitchUiOnly(parseInt(e.target.value, 10)));

      this.pitchShiftSlider.addEventListener("change", (e) => this.updatePitchUiOnly(parseInt(e.target.value, 10)));

    }

    if (this.btnPitchDown) {

      this.btnPitchDown.addEventListener("click", () => this.stepPitchUi(-1));

    }

    if (this.btnPitchUp) {

      this.btnPitchUp.addEventListener("click", () => this.stepPitchUi(1));

    }

    if (this.btnApplyPitch) {

      // 點「⚡ 套用變調」才正式向後端送出開始變調！

      this.btnApplyPitch.addEventListener("click", () => {

        const val = parseInt(this.pitchShiftSlider.value, 10) || 0;

        this.applyPitchShift(val);

      });

    }

    if (this.btnResetPitch) {

      this.btnResetPitch.addEventListener("click", () => {

        if (this.pitchShiftSlider) this.pitchShiftSlider.value = 0;

        this.updatePitchUiOnly(0);

        this.applyPitchShift(0);

      });

    }

    if (this.keyOverrideSelect) {

      this.keyOverrideSelect.addEventListener("change", (e) => this.handleManualKeyOverride(e.target.value));

    }

    if (this.detectedBpmBadge) {

      this.detectedBpmBadge.addEventListener("click", () => this.handleManualBpmOverride());

    }



    if (this.tempoSlider) {

      this.tempoSlider.addEventListener("input", (e) => this.updateTempoUiOnly(parseInt(e.target.value, 10)));

      this.tempoSlider.addEventListener("change", (e) => this.updateTempoUiOnly(parseInt(e.target.value, 10)));

    }

    if (this.btnTempoDown) {

      this.btnTempoDown.addEventListener("click", () => this.stepTempoUi(-1));

    }

    if (this.btnTempoUp) {

      this.btnTempoUp.addEventListener("click", () => this.stepTempoUi(1));

    }

    if (this.btnApplyTempo) {

      this.btnApplyTempo.addEventListener("click", () => {

        const val = parseInt(this.tempoSlider.value, 10) || this.originalBpm || 120;

        this.applyTempoShift(val);

      });

    }

    if (this.btnResetTempo) {

      this.btnResetTempo.addEventListener("click", () => {

        if (this.tempoSlider) this.tempoSlider.value = this.originalBpm || 120;

        this.updateTempoUiOnly(this.originalBpm || 120);

        this.applyTempoShift(this.originalBpm || 120);

      });

    }



    if (this.btnExportSelectedZip) {

      this.btnExportSelectedZip.addEventListener("click", () => this.exportSelectedZip());

    }

    if (this.btnExportMixdownWav) {

      this.btnExportMixdownWav.addEventListener("click", () => this.exportMixdown("wav"));

    }

    if (this.btnExportMixdownMp3) {

      this.btnExportMixdownMp3.addEventListener("click", () => this.exportMixdown("mp3"));

    }



    if (this.btnSelectAllTracks) {

      this.btnSelectAllTracks.addEventListener("click", () => this.selectAllTracks(true));

    }

    if (this.btnClearAllTracks) {

      this.btnClearAllTracks.addEventListener("click", () => this.selectAllTracks(false));

    }



    this.initCustomTrackEvents();



    if (this.btnOpenHistory) {

      this.btnOpenHistory.addEventListener("click", () => this.openHistoryModal());

    }

    if (this.btnCloseHistory) {

      this.btnCloseHistory.addEventListener("click", () => this.closeHistoryModal());

    }

    if (this.historyModal) {

      this.historyModal.addEventListener("click", (e) => {

        if (e.target === this.historyModal) this.closeHistoryModal();

      });

    }



    // Drag & Drop File Upload

    this.dropzone.addEventListener("click", () => this.fileInput.click());

    this.fileInput.addEventListener("change", (e) => {

      if (e.target.files.length > 0) {

        this.selectedFile = e.target.files[0];

        this.selectedFileLabel.textContent = `已選擇: ${this.selectedFile.name} (${(this.selectedFile.size / 1048576).toFixed(2)} MB)`;

        const url = URL.createObjectURL(this.selectedFile);

        this.loadSourcePreview(url, this.selectedFile.name);

      }

    });



    this.dropzone.addEventListener("dragover", (e) => {

      e.preventDefault();

      this.dropzone.style.borderColor = "#10b981";

    });

    this.dropzone.addEventListener("dragleave", () => {

      this.dropzone.style.borderColor = "#3b82f6";

    });

    this.dropzone.addEventListener("drop", (e) => {

      e.preventDefault();

      this.dropzone.style.borderColor = "#3b82f6";

      if (e.dataTransfer.files.length > 0) {

        this.selectedFile = e.dataTransfer.files[0];

        this.selectedFileLabel.textContent = `已選擇: ${this.selectedFile.name} (${(this.selectedFile.size / 1048576).toFixed(2)} MB)`;

        const url = URL.createObjectURL(this.selectedFile);

        this.loadSourcePreview(url, this.selectedFile.name);

      }

    });



    // 監聽本機路徑輸入框

    if (this.localPathInput) {

      const handleLocalPath = () => {

        const raw = this.localPathInput.value.trim();

        const p = raw.replace(/^["'](.*)["']$/, "$1").trim();

        if (p) {

          const fileName = p.split(/[\\/]/).pop() || p;

          const url = `/api/preview/local-file?path=${encodeURIComponent(p)}&t=${Date.now()}`;

          this.loadSourcePreview(url, fileName);

        }

      };

      this.localPathInput.addEventListener("change", handleLocalPath);

      this.localPathInput.addEventListener("blur", handleLocalPath);

    }



    this.initSourcePreviewEvents();



    // Presets

    document.querySelectorAll(".preset-btns .btn-xs[data-preset]").forEach((btn) => {

      btn.addEventListener("click", () => this.applyPreset(btn.dataset.preset));

    });

    const savePresetBtn = document.getElementById("btnSaveCustomPreset");

    if (savePresetBtn) {

      savePresetBtn.addEventListener("click", () => {

        const name = prompt("請輸入這個自訂分軌組合的名稱（例如：主唱+木吉他）：");

        if (!name || !name.trim()) return;

        const customBtn = document.createElement("button");

        customBtn.className = "btn-xs";

        customBtn.textContent = `★ ${name.trim()}`;

        const savedIds = Array.from(this.selectedNodes);

        customBtn.addEventListener("click", () => {

          this.selectedNodes = new Set(savedIds);

          this.renderDagTree();

          this.syncLiveTrackSelection();

        });

        savePresetBtn.parentElement.insertBefore(customBtn, savePresetBtn);

      });

    }



    // Prompts

    this.btnAddPrompt.addEventListener("click", () => this.addPromptFromInput());

    this.promptInput.addEventListener("keydown", (e) => {

      if (e.key === "Enter") this.addPromptFromInput();

    });

    this.renderPromptChips();



    // Start Separation

    this.btnStartSeparate.addEventListener("click", () => this.startSeparationJob());



    // Instant Mode Switch

    this.modeSelect.addEventListener("change", () => {

      if (this.currentJob) {

        this.switchJobMode(this.currentJob.jobId, this.modeSelect.value);

      }

    });



    // Transport Controls

    this.btnPlayPause.addEventListener("click", () => this.togglePlayPause());

    this.btnStop.addEventListener("click", () => this.stopPlayback());

    this.btnSoloClear.addEventListener("click", () => this.clearAllSoloMute());

    this.btnNullTest.addEventListener("click", () => this.toggleNullTest());



    this.masterVolumeSlider.addEventListener("input", (e) => {

      if (this.masterGainNode) {

        this.masterGainNode.gain.value = parseFloat(e.target.value);

      }

    });



    this.timelineScrubber.addEventListener("click", (e) => {

      if (!this.durationSec) return;

      const rect = this.timelineScrubber.getBoundingClientRect();

      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));

      const globalSec = ratio * this.durationSec;

      const targetSec = Math.max(0, globalSec - (this.leadTrimSec || 0));

      this.seekTo(targetSec);

    });



    this.btnExportZip.addEventListener("click", () => this.exportFullZip());

  }



  initSignalR() {

    this.hubConnection = new signalR.HubConnectionBuilder()

      .withUrl("/hubs/separation")

      .withAutomaticReconnect()

      .build();



    this.hubConnection.on("ProgressUpdated", (ev) => {

      document.getElementById("progressStageTag").textContent = ev.cacheHit ? "CACHE HIT ⚡" : ev.stageId;

      document.getElementById("progressTitleText").textContent = ev.stageTitle;

      document.getElementById("progressPctText").textContent = `${ev.overallPercent}%`;

      document.getElementById("progressBarFill").style.width = `${ev.overallPercent}%`;

      document.getElementById("progressSubText").textContent = ev.message;

      if (ev.vramTotalMb > 0) {

        document.getElementById("vramUsageText").textContent = `${ev.vramUsedMb} / ${ev.vramTotalMb} MB`;

      }

      this.updateBusyOverlayProgress(ev.overallPercent, ev.stageTitle, ev.message);

    });



    this.hubConnection.start().catch((err) => console.warn("SignalR:", err));

  }



  showBusyOverlay(title, sub, pct = 0, icon = "⚡") {

    if (!this.busyOverlay) return;

    if (this.busyTitle && title) this.busyTitle.textContent = title;

    if (this.busySub && sub) this.busySub.textContent = sub;

    if (this.busyIcon && icon) this.busyIcon.textContent = icon;

    this.updateBusyOverlayProgress(pct);

    this.busyOverlay.classList.add("active");

  }



  updateBusyOverlayProgress(pct, title, sub) {

    if (typeof pct === "number") {

      const clamped = Math.max(0, Math.min(100, pct));

      if (this.busyFill) this.busyFill.style.width = `${clamped}%`;

      if (this.busyPct) this.busyPct.textContent = `${clamped.toFixed(clamped % 1 === 0 ? 0 : 1)}%`;

    }

    if (title && this.busyTitle) this.busyTitle.textContent = title;

    if (sub && this.busySub) this.busySub.textContent = sub;

  }



  hideBusyOverlay() {

    if (!this.busyOverlay) return;

    this.busyOverlay.classList.remove("active");

  }



  async loadSystemStatus() {

    try {

      const res = await fetch("/api/system/status");

      const status = await res.json();

      document.getElementById("gpuNameText").textContent = status.gpuName;

      document.getElementById("vramUsageText").textContent = `${status.vramUsedMb} / ${status.vramTotalMb} MB`;

      document.getElementById("diskFreeText").textContent = `${status.diskFreeGb} GB`;

      document.getElementById("engineModePill").textContent = status.audioSeparatorInstalled

        ? "AI GPU + C# SIMD Ready"

        : "C# SIMD Spectral Engine Ready (可選安裝 Python 權重)";

    } catch (e) {

      console.error(e);

    }

  }



  async loadDagCatalog() {

    const res = await fetch("/api/dag/catalog");

    const data = await res.json();

    this.catalog = data.selectableLeaves || [];

    this.selectedNodes = new Set(this.catalog.filter((n) => n.defaultSelected).map((n) => n.nodeId));

    for (const p of this.prompts) {

      this.selectedNodes.add(`STEM_18_AUDIOSEP_${p.toUpperCase()}`);

    }

    this.renderDagTree();

  }



  renderDagTree() {

    this.dagTreeContainer.innerHTML = "";

    const groups = {};

    for (const node of this.catalog) {

      if (!groups[node.groupCategory]) groups[node.groupCategory] = [];

      groups[node.groupCategory].push(node);

    }



    if (this.prompts.length > 0) {

      groups["Custom AudioSep (自訂指定樂器)"] = this.prompts.map((p) => ({

        nodeId: `STEM_18_AUDIOSEP_${p.toUpperCase()}`,

        displayName: `18. 指定樂器抽離 [${p}]`,

        groupCategory: "Custom AudioSep (自訂指定樂器)",

        colorHex: "#E879F9",

        description: `由 AudioSep 文字提示獨立抽出的 [${p}] 音軌`

      }));

    }



    for (const [groupName, nodes] of Object.entries(groups)) {

      const header = document.createElement("div");

      header.className = "dag-group-header";

      header.textContent = groupName;

      this.dagTreeContainer.appendChild(header);



      for (const node of nodes) {

        const row = document.createElement("label");

        row.className = "dag-node-item";

        row.title = node.description;



        const chk = document.createElement("input");

        chk.type = "checkbox";

        chk.checked = this.selectedNodes.has(node.nodeId);

        chk.addEventListener("change", () => {

          if (chk.checked) this.selectedNodes.add(node.nodeId);

          else this.selectedNodes.delete(node.nodeId);

          this.selectedCountBadge.textContent = `${this.selectedNodes.size} 軌`;

          this.syncLiveTrackSelection();

        });



        const dot = document.createElement("span");

        dot.className = "node-color-dot";

        dot.style.backgroundColor = node.colorHex;



        const txt = document.createElement("span");

        txt.textContent = node.displayName;



        row.appendChild(chk);

        row.appendChild(dot);

        row.appendChild(txt);

        this.dagTreeContainer.appendChild(row);

      }

    }

    this.selectedCountBadge.textContent = `${this.selectedNodes.size} 軌`;

  }



  applyPreset(preset) {

    this.selectedNodes.clear();

    for (const node of this.catalog) {

      if (preset === "all") {

        this.selectedNodes.add(node.nodeId);

      } else if (preset === "none") {

        // leave empty

      } else if (preset === "vocals" && node.groupCategory.includes("Vocal")) {

        this.selectedNodes.add(node.nodeId);

      } else if (preset === "drums" && node.groupCategory.includes("Drum")) {

        this.selectedNodes.add(node.nodeId);

      } else if (preset === "rhythm" && (node.groupCategory.includes("Drum") || node.nodeId === "STEM_12_BASS")) {

        this.selectedNodes.add(node.nodeId);

      } else if (preset === "inst" && (node.groupCategory.includes("Instrument") || node.groupCategory.includes("Orchestral"))) {

        this.selectedNodes.add(node.nodeId);

      } else if (preset === "karaoke" && !node.nodeId.includes("VOCAL_LEAD") && !node.nodeId.includes("BREATH")) {

        this.selectedNodes.add(node.nodeId);

      }

    }

    if (preset === "all" || preset === "inst" || preset === "karaoke") {

      for (const p of this.prompts) {

        this.selectedNodes.add(`STEM_18_AUDIOSEP_${p.toUpperCase()}`);

      }

    }

    this.renderDagTree();

    this.syncLiveTrackSelection();

  }



  syncLiveTrackSelection() {

    if (!this.tracks || this.tracks.length === 0) return;

    for (const t of this.tracks) {

      const visible = t.meta?.isOriginalReference || this.selectedNodes.has(t.nodeId);

      t.hiddenByTree = !visible;

      if (t.rowEl) {

        t.rowEl.style.display = visible ? "" : "none";

      }

    }

    this.updateTrackGains();

  }



  async addPromptFromInput() {

    const val = this.promptInput.value.trim().toLowerCase();

    this.promptInput.value = "";

    if (!val) return;



    const customNodeId = `STEM_18_AUDIOSEP_${val.toUpperCase()}`;

    if (!this.prompts.includes(val)) {

      this.prompts.push(val);

    }

    this.selectedNodes.add(customNodeId);

    this.renderPromptChips();

    this.renderDagTree();



    // 若目前已載入歌曲，立即向後端動態抽離該樂器音軌並掛載進右側混音台！

    if (this.currentJob && this.currentJob.jobId) {

      try {

        this.btnAddPrompt.disabled = true;

        this.btnAddPrompt.textContent = "抽離中...";

        const res = await fetch(`/api/jobs/${this.currentJob.jobId}/prompt/${encodeURIComponent(val)}`, {

          method: "POST"

        });

        if (res.ok) {

          const data = await res.json();

          if (data.job) {

            await this.loadJobIntoMixer(data.job);

          }

        }

      } catch (e) {

        console.error(e);

      } finally {

        this.btnAddPrompt.disabled = false;

        this.btnAddPrompt.textContent = "+ 新增";

      }

    }

  }



  renderPromptChips() {

    this.promptTagsContainer.innerHTML = "";

    for (const p of this.prompts) {

      const chip = document.createElement("span");

      chip.className = "prompt-chip";

      chip.innerHTML = `${p} <b class="rm-chip">×</b>`;

      chip.querySelector(".rm-chip").addEventListener("click", () => {

        this.prompts = this.prompts.filter((item) => item !== p);

        this.selectedNodes.delete(`STEM_18_AUDIOSEP_${p.toUpperCase()}`);

        this.renderPromptChips();

        this.renderDagTree();

        this.syncLiveTrackSelection();

      });

      this.promptTagsContainer.appendChild(chip);

    }

  }



  async startSeparationJob() {

    const localPath = this.localPathInput.value.trim();

    if (!this.selectedFile && !localPath) {

      alert("請先選擇 MP3/WAV/FLAC 或 MP4 影片檔案，或貼上本機檔案路徑！");

      return;

    }



    this.stopPlayback();

    this.stopSourcePreview();

    this.btnStartSeparate.disabled = true;

    this.showBusyOverlay("⚡ AI 深度神經分軌中...", "RTX 4050 級聯模型分離運算中...", 0, "🎛️");



    const formData = new FormData();

    if (this.selectedFile) formData.append("file", this.selectedFile);

    if (localPath) formData.append("localFilePath", localPath);

    formData.append("selectedNodes", JSON.stringify(Array.from(this.selectedNodes)));

    formData.append("prompts", JSON.stringify(this.prompts));

    formData.append("mode", this.modeSelect.value);

    formData.append("useFp16", document.getElementById("chkFp16").checked);

    formData.append("autoMidi", document.getElementById("chkAutoMidi").checked);



    try {
      let res;
      try {
        res = await fetch("/api/jobs/separate", { method: "POST", body: formData });
      } catch (netErr) {
        throw new Error(`無法連線至本機後端伺服器 (請確認 Visual Studio 專案已正常啟動執行中): ${netErr.message}`);
      }
      let data = null;
      try {
        data = await res.json();
      } catch (jsonErr) {
        throw new Error(`後端回應格式異常 (HTTP ${res.status}): ${jsonErr.message}`);
      }
      if (!res.ok) throw new Error(data?.error || `分軌失敗 (HTTP ${res.status})`);
      
      this.updateBusyOverlayProgress(20, "分軌運算完成，正在將 21 軌解碼載入混音台...", "正在初始化音訊緩衝區...");
      await this.loadJobIntoMixer(data);
    } catch (err) {
      console.error("[SeparationJob] 分軌或混音台載入失敗:", err);
      alert(`分軌執行失敗: ${err.message}`);
      this.hideBusyOverlay();
    } finally {

      this.btnStartSeparate.disabled = false;

    }

  }



  async switchJobMode(jobId, mode) {

    const wasPlaying = this.isPlaying;

    const currentPos = this.getCurrentTimeSec();

    const currentBpm = this.currentBpm || this.originalBpm;

    const currentLeadTrim = this.leadTrimSec;

    const currentPitch = (this.currentJob && typeof this.currentJob.currentPitchShift === "number")

      ? this.currentJob.currentPitchShift

      : (parseInt(this.pitchShiftSlider?.value, 10) || 0);

    const curKey = this.currentJob?.detectedKey || "";

    const curKeyZh = this.currentJob?.detectedKeyDisplayName || "";

    this.stopPlayback();



    this.showBusyOverlay(

      "🔄 正在切換分離模式...",

      `正在重新計算 32-bit Float 音訊矩陣並保持變調狀態 (${currentPitch >= 0 ? "+" : ""}${currentPitch} 半音)...`,

      20,

      "🎛️"

    );



    try {

      const q = new URLSearchParams();

      if (currentPitch !== 0) q.set("pitchShift", currentPitch);

      if (curKey) q.set("key", curKey);

      if (curKeyZh) q.set("keyDisplayName", curKeyZh);



      const url = `/api/jobs/${jobId}/mode/${mode}` + (q.toString() ? `?${q.toString()}` : "");

      const res = await fetch(url, { method: "POST" });

      if (res.ok) {

        const updated = await res.json();

        if (!updated.detectedBpm && currentBpm) {

          updated.detectedBpm = currentBpm;

        }

        await this.loadJobIntoMixer(updated);

        if (currentLeadTrim > 0) {

          this.applyLeadTrim(currentLeadTrim, false);

        }

        if (wasPlaying) {

          this.seekTo(currentPos);

          this.startPlayback();

        }

        try {

          await this.saveCurrentProject(true);

        } catch {}

      }

    } catch (err) {

      alert("切換分離模式失敗: " + err.message);

    } finally {

      this.hideBusyOverlay();

    }

  }



  ensureAudioContext() {

    if (!this.audioCtx) {

      const AudioContextClass = window.AudioContext || window.webkitAudioContext;

      this.audioCtx = new AudioContextClass();

      this.masterGainNode = this.audioCtx.createGain();

      this.masterGainNode.gain.value = parseFloat(this.masterVolumeSlider.value);



      this.masterLimiter = this.audioCtx.createDynamicsCompressor();

      this.masterLimiter.threshold.value = -0.5; // -0.5 dBFS 類比級母帶限制器防爆音天花板

      this.masterLimiter.knee.value = 6.0; // soft knee 平滑壓縮過渡

      this.masterLimiter.ratio.value = 20.0; // Brickwall 剛性限制

      this.masterLimiter.attack.value = 0.002; // 2ms 極速瞬態捕捉

      this.masterLimiter.release.value = 0.08; // 80ms 快速釋放



      this.masterGainNode.connect(this.masterLimiter);

      this.masterLimiter.connect(this.audioCtx.destination);

    }

    if (this.audioCtx.state === "suspended") {

      this.audioCtx.resume();

    }

  }



  async loadJobIntoMixer(jobResult) {

    this.stopPlayback();

    this.currentJob = jobResult;

    // 徹底清除前一專案殘留狀態，防止跨專案污染
    this.originalBpm = null;
    this.currentBpm = null;
    this.appliedBpm = null;
    this.leadTrimSec = 0;

    // 徹底中斷並釋放舊專案的所有 AudioNode 與 AudioBuffer，防範 Chromium WebAudio 記憶體 OOM
    if (this.tracks && this.tracks.length > 0) {
      for (const t of this.tracks) {
        try { t.gainNode?.disconnect(); } catch {}
        try { t.panNode?.disconnect(); } catch {}
        t.audioBuffer = null;
        t.gainNode = null;
        t.panNode = null;
        t.canvas = null;
        t.rowEl = null;
      }
    }
    this.tracks = [];
    this.originalMixBuffer = null;
    if (this.mixerTracksContainer) {
      this.mixerTracksContainer.innerHTML = '';
    }



    try {

      sessionStorage.setItem("stemforge_last_job", JSON.stringify(jobResult));

    } catch {}

    this.ensureAudioContext();

    this.showBusyOverlay(

      "📂 正在載入音軌至混音台...",

      `正在並行解碼 ${jobResult.stems.length} 條 32-bit Float 音訊緩衝區...`,

      25,

      "🎚️"

    );



    const nullEl = document.getElementById("nullCancellationBadge");
    if (nullEl) {
      nullEl.textContent = `Null: ${jobResult.nullTestCancellationDbFs}dB`;
      nullEl.title = `所有分軌相加與原曲的最大相位誤差: ${jobResult.nullTestCancellationDbFs} dBFS`;
    }



    // 先解析專案儲存狀態 (project_state.json) 以便同時還原模式、音高與速度

    let earlyProjectState = null;

    if (jobResult.projectState) {

      earlyProjectState = jobResult.projectState;

    } else if (jobResult.projectStateJson) {

      try {

        earlyProjectState = typeof jobResult.projectStateJson === "string"

          ? JSON.parse(jobResult.projectStateJson)

          : jobResult.projectStateJson;

      } catch { }

    }



    const savedState = earlyProjectState?.saved || {};

    const initState = earlyProjectState?.initial || {};



    // 1. 還原分離模式 (Separation Mode)

    let activeMode = "BitAccurateResidual";

    if (savedState.separationMode) {

      activeMode = savedState.separationMode;

    } else if (earlyProjectState?.separationMode) {

      activeMode = earlyProjectState.separationMode;

    } else if (jobResult.activeMode !== undefined && jobResult.activeMode !== null) {

      activeMode = typeof jobResult.activeMode === "number"

        ? (["BitAccurateResidual", "BitAccurateProportional", "PureIsolation", "AiTrainingDry"][jobResult.activeMode] || "BitAccurateResidual")

        : String(jobResult.activeMode);

    }

    if (this.modeSelect) {

      this.modeSelect.value = activeMode;

    }



    // 2. 還原原調與變調狀態 (Pitch Shift)

    // 優先順序：後端即時狀態 jobResult.detectedKey > 專案存檔 saved.pitch.originalKey > 早期狀態 > 預設值

    const detectedKey = jobResult.detectedKey || savedState.pitch?.originalKey || earlyProjectState?.detectedKey || "D Major";

    const detectedKeyDisplay = jobResult.detectedKeyDisplayName || savedState.pitch?.originalKeyDisplayName || earlyProjectState?.detectedKeyDisplayName || (detectedKey + " 調");

    jobResult.detectedKey = detectedKey;

    jobResult.detectedKeyDisplayName = detectedKeyDisplay;



    if (this.detectedKeyBadge) {

      this.detectedKeyBadge.textContent = `原: ${this.formatShortKeyDisplay(detectedKey, detectedKeyDisplay)} ▾`; this.detectedKeyBadge.title = `原調: ${detectedKeyDisplay}（點擊修改）`;

    }

    if (this.keyOverrideSelect && detectedKey) {

      const matchOpt = Array.from(this.keyOverrideSelect.options).find(o => o.value.startsWith(detectedKey + "|"));

      if (matchOpt) this.keyOverrideSelect.value = matchOpt.value;

    }



    let savedPitch = 0;

    if (typeof jobResult.currentPitchShift === "number") {

      savedPitch = jobResult.currentPitchShift;

    } else if (savedState.pitch && typeof savedState.pitch.pitchShiftSemitones === "number") {

      savedPitch = savedState.pitch.pitchShiftSemitones;

    } else if (earlyProjectState && typeof earlyProjectState.pitchShift === "number") {

      savedPitch = earlyProjectState.pitchShift;

    }

    jobResult.currentPitchShift = savedPitch;

    if (this.pitchShiftSlider) {

      this.pitchShiftSlider.value = savedPitch;

    }

    this.updatePitchUiOnly(savedPitch);



    // 3. 還原拍速狀態 (BPM)：嚴格區分原速 (originalBpm) 與目標拍速 (targetBpm)，杜絕相互覆蓋

    let bpmVal = 120;

    if (savedState.tempo?.originalBpm && savedState.tempo.originalBpm > 20) {

      bpmVal = Math.round(savedState.tempo.originalBpm * 10) / 10;

    } else if (jobResult.initialBpm && jobResult.initialBpm > 20) {

      bpmVal = Math.round(jobResult.initialBpm * 10) / 10;

    } else if (jobResult.detectedBpm && jobResult.detectedBpm > 20) {

      bpmVal = Math.round(jobResult.detectedBpm * 10) / 10;

    } else if (earlyProjectState?.originalBpm && earlyProjectState.originalBpm > 20) {

      bpmVal = Math.round(earlyProjectState.originalBpm * 10) / 10;

    }

    this.originalBpm = bpmVal;

    jobResult.detectedBpm = bpmVal;



    let targetBpm = bpmVal;

    if (savedState.tempo?.lastModifiedBpm && savedState.tempo.lastModifiedBpm > 20) {

      targetBpm = Math.round(savedState.tempo.lastModifiedBpm * 10) / 10;

    } else if (savedState.tempo?.targetBpm && savedState.tempo.targetBpm > 20) {

      targetBpm = Math.round(savedState.tempo.targetBpm * 10) / 10;

    } else if (typeof jobResult.targetBpm === "number" && jobResult.targetBpm > 20) {

      targetBpm = Math.round(jobResult.targetBpm * 10) / 10;

    } else if (earlyProjectState?.targetBpm && earlyProjectState.targetBpm > 20) {

      targetBpm = Math.round(earlyProjectState.targetBpm * 10) / 10;

    }

    this.currentBpm = targetBpm;
    // 嚴格判定當前音訊實際生效之拍速 (appliedBpm)：若尚未點擊套用新拍速，則音軌真實生效速度一律為原速 originalBpm
    const isAlreadyShifted = (savedState.tempo?.lastModifiedBpm && Math.abs(savedState.tempo.lastModifiedBpm - bpmVal) > 0.5) ||
                             (typeof jobResult.currentTempoRatio === 'number' && Math.abs(jobResult.currentTempoRatio - 1.0) > 0.005);
    this.appliedBpm = isAlreadyShifted ? targetBpm : bpmVal;
    jobResult.targetBpm = targetBpm;



    if (this.detectedBpmBadge) {

      this.detectedBpmBadge.textContent = `原: ${bpmVal} ▾`; this.detectedBpmBadge.title = `原速: ${bpmVal} BPM（點擊手動修改）`;

    }

    if (this.tempoSlider) {

      const minBpm = Math.max(40, Math.round(bpmVal * 0.6));

      const maxBpm = Math.min(260, Math.round(bpmVal * 1.5));

      this.tempoSlider.min = minBpm;

      this.tempoSlider.max = maxBpm;

      this.tempoSlider.value = targetBpm;

    }

    this.updateTempoUiOnly(targetBpm);



    if (jobResult.reaperRppUrl) {

      this.btnDownloadRpp.href = jobResult.reaperRppUrl;

      this.btnDownloadRpp.classList.remove("disabled");

    }

    this.btnExportZip.disabled = false;



    if (this.btnSaveProject) this.btnSaveProject.disabled = false;

    if (this.btnSaveAsProject) this.btnSaveAsProject.disabled = false;

    if (this.btnSelectAllTracks) this.btnSelectAllTracks.disabled = false;

    if (this.btnClearAllTracks) this.btnClearAllTracks.disabled = false;

    this.checkedNodeIds = new Set();



    this.mixerTracksContainer.innerHTML = `<div class="empty-mixer-state">正在將 ${jobResult.stems.length} 條 32-bit Float 音軌解碼載入 WebAudio 同步緩衝區...</div>`;



    // 1. 直接精確設定全曲時長 (從後端 Job 結果讀取，絕不依賴母帶解碼)
    this.durationSec = jobResult.durationSeconds || 180;
    const totalTimeEl = document.getElementById("totalTimeText");
    if (totalTimeEl) totalTimeEl.textContent = this.formatTime(this.durationSec);

    // 2. 解碼原曲供 Null Test 反相抵消使用 (安全下載，自帶超輕量備援，絕不呼叫超大 Sample 的 createBuffer)
    try {
      this.originalMixBuffer = await this.loadAudioBufferSafely(jobResult.sourceAudioUrl, 2);
    } catch (e) {
      console.warn("[DAW] 原曲母帶載入略過:", e);
    }
    if (!this.originalMixBuffer) {
      console.warn("[DAW] 原曲母帶未載入，建立安全最小備援 Buffer (44100 樣本)");
      try {
        this.originalMixBuffer = this.audioCtx.createBuffer(2, 44100, 44100);
      } catch (bufErr) {
        console.warn("[DAW] 建立最小備援 Buffer 異常:", bufErr);
        this.originalMixBuffer = null;
      }
    }

    // 3. 計算原曲母帶之 Peak 與 RMS dBFS (具備嚴密空值防禦)
    let origPeakDb = "-0.0";
    let origRmsDb = "-14.0";
    if (this.originalMixBuffer && this.originalMixBuffer.length > 0) {
      try {
        let origMaxVal = 0;
        let origSumSq = 0;
        const ch0 = this.originalMixBuffer.getChannelData(0);
        const chStep = Math.max(1, Math.floor(ch0.length / 50000));
        let origCnt = 0;
        for (let i = 0; i < ch0.length; i += chStep) {
          const v = Math.abs(ch0[i]);
          if (v > origMaxVal) origMaxVal = v;
          origSumSq += v * v;
          origCnt++;
        }
        origPeakDb = origMaxVal > 0 ? (20 * Math.log10(origMaxVal)).toFixed(1) : "-0.0";
        origRmsDb = origCnt > 0 ? (20 * Math.log10(Math.sqrt(origSumSq / origCnt))).toFixed(1) : "-14.0";
      } catch {}
    }

    const originalTrackStem = {

      nodeId: "TRACK_00_ORIGINAL",

      displayName: "🎵 原曲母帶 (Original Reference)",

      colorHex: "#38bdf8",

      peakDbFs: origPeakDb,

      rmsDbFs: origRmsDb,

      relativeUrl: jobResult.sourceAudioUrl,

      fromCache: false,

      isOriginalReference: true

    };



    // 平行下載並解碼所有分軌

    this.tracks = [];

    const decodedStems = [];

    const queue = [...jobResult.stems];
    const totalStems = jobResult.stems.length;
    let decodedCount = 0;
    const concurrency = 1; // 序列單軌解碼，防止 21 條長音軌 (2GB+) 瞬間疊加引起 Chromium OOM 拋出 createBuffer failed

    const loadWorker = async () => {
      while (queue.length > 0) {
        const stem = queue.shift();
        if (!stem) break;
        const audioBuffer = await this.loadAudioBufferSafely(stem.relativeUrl);
        decodedStems.push({ stem, audioBuffer });
        decodedCount++;
        const pct = 25 + Math.round((decodedCount / totalStems) * 60);
        this.updateBusyOverlayProgress(pct, `正在解碼音軌 (${decodedCount}/${totalStems})...`, stem.displayName || stem.nodeId);
      }
    };

    const workers = [];

    for (let i = 0; i < Math.min(concurrency, jobResult.stems.length); i++) {

      workers.push(loadWorker());

    }

    await Promise.all(workers);



    const allStemsToRender = [

      { stem: originalTrackStem, audioBuffer: this.originalMixBuffer },

      ...decodedStems

    ];



    // 解析專案儲存狀態 (project_state.json)

    let projectState = null;

    if (jobResult.projectState) {

      projectState = jobResult.projectState;

    } else if (jobResult.projectStateJson) {

      try {

        projectState = typeof jobResult.projectStateJson === "string"

          ? JSON.parse(jobResult.projectStateJson)

          : jobResult.projectStateJson;

      } catch { }

    }

    this.currentJob.projectState = projectState;



    this.mixerTracksContainer.innerHTML = "";



    for (const { stem, audioBuffer } of allStemsToRender) {

      const gainNode = this.audioCtx.createGain();

      const panNode = this.audioCtx.createStereoPanner();

      panNode.connect(gainNode);

      gainNode.connect(this.masterGainNode);



      const isOriginal = !!stem.isOriginalReference;

      const isResidual = stem.nodeId.startsWith("STEM_19_RESIDUAL");

      const savedState = projectState?.trackStates?.[stem.nodeId];



      let initialRegions = [{

        id: 1,

        startSec: 0,

        endSec: this.durationSec,

        muted: false

      }];

      let nextRegId = 2;



      if (savedState && Array.isArray(savedState.regions) && savedState.regions.length > 0) {

        initialRegions = savedState.regions.map(r => ({

          id: r.id || 1,

          startSec: Number(r.startSec) || 0,

          endSec: Number(r.endSec) || this.durationSec,

          muted: !!r.muted

        }));

        nextRegId = initialRegions.reduce((m, r) => Math.max(m, r.id || 1), 1) + 1;

      }



      const trackObj = {

        nodeId: stem.nodeId,

        meta: stem,

        audioBuffer,

        gainNode,

        panNode,

        solo: savedState ? !!savedState.solo : false,

        mute: savedState ? !!savedState.mute : (isOriginal || isResidual),

        invertPhase: savedState ? !!savedState.invertPhase : false,

        volume: savedState && typeof savedState.volume === "number" ? savedState.volume : 1.0,

        pan: savedState && typeof savedState.pan === "number" ? savedState.pan : 0.0,

        rowEl: null,

        canvas: null,

        playheadEl: null,

        regions: initialRegions,

        nextRegionId: nextRegId,

        regionsOverlayEl: null,

        scissorLineEl: null,

        scissorLabelEl: null,

        offsetSec: stem.offsetSeconds || (savedState ? (typeof savedState.offsetSec === "number" ? savedState.offsetSec : 0.0) : 0.0)

      };



      this.tracks.push(trackObj);

      this.renderTrackStrip(trackObj);

      this.renderTrackRegions(trackObj);

    }



    this.updateTrackGains();



    const savedLeadTrim = projectState?.saved?.leadTrim?.leadTrimSec !== undefined

      ? projectState.saved.leadTrim.leadTrimSec

      : (projectState && typeof projectState.leadTrimSec === "number" ? projectState.leadTrimSec : 0);

    if (savedLeadTrim > 0) {

      this.applyLeadTrim(savedLeadTrim, false);

    } else {

      this.applyLeadTrim(0, false);

    }



    // 確保全部 DOM 掛載完成後繪製高解析度正規化波形

    setTimeout(() => {

      for (const t of this.tracks) {

        this.drawWaveform(t);

      }

      this.renderLeadTrimOverlays();

      this.updateTrackOrderButtons();

      this.hideBusyOverlay();

    }, 50);



    this.pauseOffsetSec = 0;

    this.btnPlayPause.disabled = false;

    this.btnStop.disabled = false;

    this.btnSoloClear.disabled = false;

    this.btnNullTest.disabled = false;

  }



  renderTrackStrip(track) {

    const { meta } = track;

    const row = document.createElement("div");

    row.className = "track-row" + (meta.isOriginalReference ? " reference-track" : "");

    track.rowEl = row;



    row.innerHTML = `

      <div class="track-info">

        ${meta.isOriginalReference ? "" : `

          <div class="track-drag-handle" title="按住可上下拖曳調整音軌順序 (拖至人聲旁比對)" draggable="true">⠿</div>

          <div class="track-reorder-btns">

            <button class="btn-track-move btn-track-up" title="上移一軌 (與上方音軌並列比對)">▲</button>

            <button class="btn-track-move btn-track-down" title="下移一軌">▼</button>

          </div>

        `}

        <div class="track-select-box">

          <input type="checkbox" class="track-select-chk" title="勾選以加入自訂打包下載" ${meta.isOriginalReference ? "" : "checked"} />

        </div>

        <div class="track-color-bar" style="background:${meta.colorHex}"></div>

        <div class="track-title-wrap">

          <div class="track-name" title="${meta.displayName}">${meta.displayName}</div>

          <div class="track-meta">Peak: ${meta.peakDbFs} dB | RMS: ${meta.rmsDbFs} dB ${meta.fromCache ? "⚡Cache" : ""}</div>

        </div>

        ${meta.isOriginalReference ? "" : `<button class="btn-track-remove" title="刪除此音軌 (從工程與混音器中移除)">✕</button>`}

      </div>

      <div class="track-controls">

        <div class="track-controls-btns">

          <button class="m-btn solo ${track.solo ? "active" : ""}" title="Solo 獨奏此軌 (對比原曲)">S</button>

          <button class="m-btn mute ${track.mute ? "active" : ""}" title="Mute 靜音此軌">M</button>

          <button class="m-btn invert ${track.invertPhase ? "active" : ""}" title="Phase Invert 180° 反相 (即時反相測試)">Ø</button>

        </div>

        <div class="track-controls-sliders">

          <div class="fader-wrap">

            <input type="range" class="vol-slider" min="0" max="4.0" step="0.02" value="${track.volume ?? 1.0}" title="音量推子: 0.0 dB (100%)" />

            <input type="range" class="pan-slider" min="-1" max="1" step="0.05" value="${track.pan ?? 0.0}" title="立體聲 Pan (L/R)" />

          </div>

          ${meta.isOriginalReference ? "" : `

          <div class="track-nudge-widget" title="平移對齊微調：點擊 ◀ 提前 10ms，點擊 ▶ 延後 10ms (Shift: 1ms, Ctrl: 50ms) / 雙擊歸零">

            <button class="btn-nudge-step btn-nudge-left" title="提前 10ms (Shift: 1ms, Ctrl: 50ms)">◀</button>

            <span class="nudge-val-badge" title="目前平移量 (點擊手動輸入 / 雙擊歸零)">0ms</span>

            <button class="btn-nudge-step btn-nudge-right" title="延後 10ms (Shift: 1ms, Ctrl: 50ms)">▶</button>

          </div>

          `}

        </div>

      </div>

      <div class="track-waveform-wrap">

        <canvas class="track-waveform-canvas" height="58"></canvas>

        <div class="track-regions-overlay"></div>

        <div class="scissor-indicator-line">

          <span class="scissor-indicator-label">✂️ 00:00.000</span>

        </div>

        <div class="track-playhead" style="left:0%"></div>

      </div>

      <div class="track-actions">

        ${meta.isOriginalReference ? 

          `<span class="ref-badge">參照軌 REF</span>

           <a class="act-link" href="${meta.relativeUrl}" download title="下載原曲母帶">原曲</a>` :

          `<button class="act-link btn-denoise" title="一鍵 AI 頻譜自適應降噪 (消除環境底噪、電流聲與金屬毛刺)">🧼 降噪</button>

           <button class="act-link btn-deep-clean" title="二次深度提純：一鍵消除動態串音、樂器滲漏與跨軌殘留 (Deep Bleed Cleaner)">✨ 提純</button>

           <a class="act-link" href="${meta.relativeUrl}" download title="下載 32-bit Float WAV">WAV</a>

           <button class="act-link btn-midi" title="轉出此軌 MIDI 音符檔 (.mid)">🎹 MIDI</button>

           <button class="act-link btn-delete-track" title="刪除此音軌 (從工程與混音器中移除)">🗑️ 刪除</button>`

        }

      </div>

    `;



    const chkSelect = row.querySelector(".track-select-chk");

    const btnSolo = row.querySelector(".m-btn.solo");

    const btnMute = row.querySelector(".m-btn.mute");

    const btnInvert = row.querySelector(".m-btn.invert");

    const volSlider = row.querySelector(".vol-slider");

    const panSlider = row.querySelector(".pan-slider");

    const wfWrap = row.querySelector(".track-waveform-wrap");

    const canvas = row.querySelector(".track-waveform-canvas");

    const btnMidi = row.querySelector(".btn-midi");



    const regionsOverlay = row.querySelector(".track-regions-overlay");

    const scissorLine = row.querySelector(".scissor-indicator-line");

    const scissorLabel = row.querySelector(".scissor-indicator-label");



    track.canvas = canvas;

    track.playheadEl = row.querySelector(".track-playhead");

    track.regionsOverlayEl = regionsOverlay;

    track.scissorLineEl = scissorLine;

    track.scissorLabelEl = scissorLabel;



    // 預設全勾選 (原曲參照軌除外)

    if (!meta.isOriginalReference) {

      this.checkedNodeIds.add(track.nodeId);

    }

    this.updateCheckedTracksCount();



    chkSelect.addEventListener("change", () => {

      if (chkSelect.checked) {

        this.checkedNodeIds.add(track.nodeId);

      } else {

        this.checkedNodeIds.delete(track.nodeId);

      }

      this.updateCheckedTracksCount();

    });



    btnSolo.addEventListener("click", () => {

      track.solo = !track.solo;

      btnSolo.classList.toggle("active", track.solo);

      this.updateTrackGains();

    });



    btnMute.addEventListener("click", () => {

      track.mute = !track.mute;

      btnMute.classList.toggle("active", track.mute);

      this.updateTrackGains();

    });



    btnInvert.addEventListener("click", () => {

      track.invertPhase = !track.invertPhase;

      btnInvert.classList.toggle("active", track.invertPhase);

      this.updateTrackGains();

    });



    const updateVolTooltip = (vol) => {

      const db = vol > 0.001 ? (20 * Math.log10(vol)).toFixed(1) : "-∞";

      const sign = db > 0 ? "+" : "";

      volSlider.title = `音量推子: ${sign}${db} dB (${(vol * 100).toFixed(0)}%) [雙擊還原 0 dB]`;

    };

    updateVolTooltip(track.volume ?? 1.0);



    volSlider.addEventListener("input", (e) => {

      track.volume = parseFloat(e.target.value);

      updateVolTooltip(track.volume);

      this.updateTrackGains();

    });



    volSlider.addEventListener("dblclick", () => {

      track.volume = 1.0;

      volSlider.value = 1.0;

      updateVolTooltip(1.0);

      this.updateTrackGains();

    });



    panSlider.addEventListener("input", (e) => {

      track.pan = parseFloat(e.target.value);

      track.panNode.pan.value = track.pan;

    });



    panSlider.addEventListener("dblclick", () => {

      track.pan = 0.0;

      panSlider.value = 0.0;

      if (track.panNode && track.panNode.pan) track.panNode.pan.value = 0.0;

    });



    // ↔️ 滑鼠按住波形拖曳對齊 (Drag to Align / Slip Edit)

    let isMouseDown = false;

    let startClientX = 0;

    let initialOffset = 0;

    let hasDragged = false;



    wfWrap.addEventListener("mousedown", (e) => {

      if (e.target.closest(".clip-action-pill") || e.button !== 0) return;

      if (this.currentTool === "scissors" || this.currentTool === "mute") return;



      isMouseDown = true;

      startClientX = e.clientX;

      initialOffset = track.offsetSec || 0.0;

      hasDragged = false;

    });



    const onWindowMouseMove = (e) => {

      if (!isMouseDown) return;

      const deltaPx = e.clientX - startClientX;

      if (!hasDragged && Math.abs(deltaPx) > 3) {

        hasDragged = true;

        wfWrap.classList.add("track-dragging");

      }

      if (hasDragged) {

        const rect = wfWrap.getBoundingClientRect();

        const deltaSec = (deltaPx / rect.width) * (this.durationSec || 60);

        track.offsetSec = Math.round((initialOffset + deltaSec) * 1000) / 1000;

        this.drawWaveform(track);

        this.renderTrackRegions(track);

        this.updateTrackOffsetDisplay(track);

        this.showDragBadge(e.clientX, e.clientY, track.offsetSec);

      }

    };



    const onWindowMouseUp = (e) => {

      if (!isMouseDown) return;

      isMouseDown = false;

      wfWrap.classList.remove("track-dragging");

      this.hideDragBadge();



      if (hasDragged) {

        this.setTrackOffset(track, track.offsetSec, true);

        this.showToast(`↔️ [${meta.displayName}] 平移已對齊至 ${track.offsetSec >= 0 ? "+" : ""}${(track.offsetSec * 1000).toFixed(1)} ms`);

      }

    };



    window.addEventListener("mousemove", onWindowMouseMove);

    window.addEventListener("mouseup", onWindowMouseUp);



    wfWrap.addEventListener("mousemove", (e) => {

      if (this.currentTool === "scissors") {

        const rect = wfWrap.getBoundingClientRect();

        const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));

        const pct = (x / rect.width) * 100;

        const curSec = (x / rect.width) * this.durationSec;

        scissorLine.style.display = "block";

        scissorLine.style.left = `${pct}%`;

        scissorLabel.textContent = `✂️ ${this.formatTime(curSec)}`;

      } else {

        scissorLine.style.display = "none";

      }

    });



    wfWrap.addEventListener("mouseleave", () => {

      scissorLine.style.display = "none";

    });



    wfWrap.addEventListener("click", (e) => {

      if (e.target.closest(".clip-action-pill")) return;

      if (hasDragged) return; // 拖曳結束時不觸發跳轉播放



      const rect = wfWrap.getBoundingClientRect();

      const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));

      const clickRatio = x / rect.width;

      const clickSec = clickRatio * this.durationSec;



      if (this.currentTool === "scissors") {

        this.splitTrackRegion(track, clickSec);

      } else if (this.currentTool === "mute") {

        const reg = track.regions ? track.regions.find((r) => r.startSec <= clickSec && clickSec <= r.endSec) : null;

        if (reg) {

          this.toggleRegionMute(track, reg.id);

        }

      } else if (this.currentTool === "drag") {

        // 拖曳模式下單純點擊不做跳轉

      } else {

        const targetSec = Math.max(0, clickSec - (this.leadTrimSec || 0));

        this.seekTo(targetSec);

      }

    });



    // 綁定步進微調按鈕 (步進量可自選，預設 1ms)

    const btnNudgeLeft = row.querySelector(".btn-nudge-left");

    const btnNudgeRight = row.querySelector(".btn-nudge-right");

    const nudgeValBadge = row.querySelector(".nudge-val-badge");



    const getNudgeStep = (e) => {

      let baseStep = 0.001; // 預設 1ms

      const sel = document.getElementById("selNudgeStep");

      if (sel) {

        baseStep = parseFloat(sel.value) || 0.001;

      }

      if (e && e.shiftKey) return baseStep * 0.1; // Shift: 1/10 步進 (0.1ms)

      if (e && e.ctrlKey) return baseStep * 5;    // Ctrl: 5倍步進

      return baseStep;

    };



    if (btnNudgeLeft) {

      btnNudgeLeft.addEventListener("click", (e) => {

        const step = getNudgeStep(e);

        this.setTrackOffset(track, (track.offsetSec || 0) - step, true);

      });

    }

    if (btnNudgeRight) {

      btnNudgeRight.addEventListener("click", (e) => {

        const step = getNudgeStep(e);

        this.setTrackOffset(track, (track.offsetSec || 0) + step, true);

      });

    }

    if (nudgeValBadge) {

      // 滾輪微調：滑鼠懸浮在數值上滾動滾輪即可即時增減

      nudgeValBadge.addEventListener("wheel", (e) => {

        e.preventDefault();

        const step = getNudgeStep(e);

        const direction = e.deltaY < 0 ? 1 : -1;

        this.setTrackOffset(track, (track.offsetSec || 0) + direction * step, true);

      }, { passive: false });



      // 雙擊數值歸零

      nudgeValBadge.addEventListener("dblclick", (e) => {

        e.stopPropagation();

        this.setTrackOffset(track, 0, true);

        this.showToast(`⟲ [${meta.displayName}] 平移已歸零`);

      });



      // 點擊手動精確輸入數值 (例如輸入 +3.2 或 -15)

      nudgeValBadge.addEventListener("click", (e) => {

        if (nudgeValBadge.querySelector("input")) return;

        const currentMs = (track.offsetSec || 0) * 1000;

        const input = document.createElement("input");

        input.type = "text";

        input.className = "nudge-edit-input";

        input.value = parseFloat(currentMs.toFixed(2));



        // 避免 input 內部事件冒泡至外層 badge (防止觸發 dblclick 歸零等)

        input.addEventListener("click", (ev) => ev.stopPropagation());

        input.addEventListener("dblclick", (ev) => ev.stopPropagation());

        input.addEventListener("mousedown", (ev) => ev.stopPropagation());

        input.addEventListener("wheel", (ev) => ev.stopPropagation());



        nudgeValBadge.textContent = "";

        nudgeValBadge.appendChild(input);

        input.focus();

        input.select();



        let applied = false;

        const cleanupAndApply = (commit) => {

          if (applied) return;

          applied = true;



          let targetSec = track.offsetSec || 0;

          if (commit) {

            const cleanStr = input.value.trim().replace(/ms$/i, "").trim();

            const val = parseFloat(cleanStr);

            if (!isNaN(val)) {

              targetSec = val / 1000;

            }

          }



          // 核心修復：先將 input 移除清空，使 updateTrackOffsetDisplay 能夠正常寫入文字徽章

          nudgeValBadge.innerHTML = "";

          this.setTrackOffset(track, targetSec, true);

          this.updateTrackOffsetDisplay(track);



          if (commit && Math.abs((track.offsetSec || 0) * 1000) > 0.001) {

            const finalMs = (track.offsetSec || 0) * 1000;

            this.showToast(`↔️ [${meta.displayName}] 平移已設為 ${finalMs >= 0 ? "+" : ""}${finalMs.toFixed(1)} ms`);

          }

        };



        input.addEventListener("keydown", (ke) => {

          if (ke.key === "Enter") {

            ke.preventDefault();

            cleanupAndApply(true);

          } else if (ke.key === "Escape") {

            ke.preventDefault();

            cleanupAndApply(false);

          } else if (ke.key === "ArrowUp") {

            ke.preventDefault();

            const stepMs = getNudgeStep(ke) * 1000;

            const curVal = parseFloat(input.value) || 0;

            input.value = parseFloat((curVal + stepMs).toFixed(2));

            input.select();

          } else if (ke.key === "ArrowDown") {

            ke.preventDefault();

            const stepMs = getNudgeStep(ke) * 1000;

            const curVal = parseFloat(input.value) || 0;

            input.value = parseFloat((curVal - stepMs).toFixed(2));

            input.select();

          }

        });



        input.addEventListener("blur", () => cleanupAndApply(true));

      });

    }



    this.renderTrackRegions(track);



    const btnDenoise = row.querySelector(".btn-denoise");

    if (btnDenoise) {

      btnDenoise.addEventListener("click", async () => {

      const originalText = btnDenoise.textContent;

      btnDenoise.textContent = "⏳ 降噪中...";

      btnDenoise.disabled = true;



      try {

        const jobId = this.currentJob ? this.currentJob.jobId : (track.meta.jobId || "");

        if (!jobId) throw new Error("尚未載入有效專案");



        const r = await fetch(`/api/jobs/${jobId}/denoise/${encodeURIComponent(track.nodeId)}`, {

          method: "POST"

        });

        const d = await r.json();

        if (!r.ok) {

          throw new Error(d.error || "降噪失敗");

        }



        track.isDenoised = !!d.isDenoised;

        if (track.isDenoised) {

          btnDenoise.classList.add("active");

          btnDenoise.textContent = "🧼 已降噪 (還原)";

          btnDenoise.title = "已自適應濾除底噪與雜音，點擊可還原為未降噪原音";

        } else {

          btnDenoise.classList.remove("active");

          btnDenoise.textContent = "🧼 降噪";

          btnDenoise.title = "一鍵 AI 頻譜自適應降噪 (消除環境雜音、電流聲與金屬毛刺)";

        }



        // 重新拉取並解碼該軌音訊，更新波形與混音緩衝區

        const curPos = this.getCurrentTimeSec();

        const wasPlaying = this.isPlaying;

        const resAudio = await fetch(`${track.meta.relativeUrl}?t=${Date.now()}`);

        const buf = await resAudio.arrayBuffer();

        track.audioBuffer = await this.audioCtx.decodeAudioData(buf);

        this.drawWaveform(track);



        if (wasPlaying) {

          this.pauseOffsetSec = curPos;

          this.startPlayback();

        }



        this.showToast(`✅ [${track.meta.displayName}] ${d.message || "處理成功"}`);

      } catch (err) {

        alert("降噪處理失敗: " + err.message);

        btnDenoise.textContent = originalText;

      } finally {

        btnDenoise.disabled = false;

      }

    });

    }



    const btnDeepClean = row.querySelector(".btn-deep-clean");

    if (btnDeepClean) {

      btnDeepClean.addEventListener("click", async () => {

        const originalText = btnDeepClean.textContent;

        btnDeepClean.textContent = "⏳ 提純中...";

        btnDeepClean.disabled = true;



        try {

          const jobId = this.currentJob ? this.currentJob.jobId : (track.meta.jobId || "");

          if (!jobId) throw new Error("尚未載入有效專案");



          const r = await fetch(`/api/jobs/${jobId}/deep-clean/${encodeURIComponent(track.nodeId)}`, {

            method: "POST"

          });

          const d = await r.json();

          if (!r.ok || d.error) {

            throw new Error(d.error || "深度提純失敗");

          }



          track.isDeepCleaned = !!d.isDeepCleaned;

          if (track.isDeepCleaned) {

            btnDeepClean.classList.add("active");

            btnDeepClean.textContent = "✨ 已提純";

            btnDeepClean.title = `已深度提純 (純度提升 +${d.noiseReducedDb} dB)，點擊可還原為原音軌`;

          } else {

            btnDeepClean.classList.remove("active");

            btnDeepClean.textContent = "✨ 提純";

            btnDeepClean.title = "二次深度提純：一鍵消除動態串音、樂器滲漏與跨軌殘留 (Deep Bleed Cleaner)";

          }



          // 重新拉取並解碼該軌音訊，更新波形與混音緩衝區

          const curPos = this.getCurrentTimeSec();

          const wasPlaying = this.isPlaying;

          const resAudio = await fetch(`${track.meta.relativeUrl}?t=${Date.now()}`);

          const buf = await resAudio.arrayBuffer();

          track.audioBuffer = await this.audioCtx.decodeAudioData(buf);

          this.drawWaveform(track);



          if (wasPlaying) {

            this.pauseOffsetSec = curPos;

            this.startPlayback();

          }



          this.showToast(`✅ [${track.meta.displayName}] ${d.message || "深度提純處理成功"}`);

        } catch (err) {

          alert("深度提純處理失敗: " + err.message);

          btnDeepClean.textContent = originalText;

        } finally {

          btnDeepClean.disabled = false;

        }

      });

    }



    if (btnMidi) {

    btnMidi.addEventListener("click", async () => {

      btnMidi.textContent = "⏳...";

      btnMidi.disabled = true;

      try {

        const r = await fetch(`/api/jobs/${this.currentJob.jobId}/midi/${encodeURIComponent(track.nodeId)}`, {

          method: "POST"

        });

        const d = await r.json();

        if (d.midiUrl) {

          const a = document.createElement("a");

          a.href = d.midiUrl;

          a.download = d.fileName;

          a.click();

          btnMidi.textContent = "✅ .mid";

        }

      } catch (err) {

        alert("轉 MIDI 失敗: " + err.message);

        btnMidi.textContent = "🎹 MIDI";

      } finally {

        btnMidi.disabled = false;

      }

    });

    }



    const btnTrackRemove = row.querySelector(".btn-track-remove");

    const btnDeleteTrack = row.querySelector(".btn-delete-track");

    const handleTrackDelete = async () => {

      const confirmed = confirm(`確定要刪除音軌「${meta.displayName}」嗎？\n此操作將從混音器與工程中永久移除此音軌。`);

      if (!confirmed) return;

      await this.deleteTrack(track);

    };

    if (btnTrackRemove) btnTrackRemove.addEventListener("click", handleTrackDelete);

    if (btnDeleteTrack) btnDeleteTrack.addEventListener("click", handleTrackDelete);



    const btnTrackUp = row.querySelector(".btn-track-move.btn-track-up");

    const btnTrackDown = row.querySelector(".btn-track-move.btn-track-down");

    if (btnTrackUp) {

      btnTrackUp.addEventListener("click", () => this.moveTrack(track, -1));

    }

    if (btnTrackDown) {

      btnTrackDown.addEventListener("click", () => this.moveTrack(track, 1));

    }

    this.initTrackRowDragAndDrop(track, row);



    this.mixerTracksContainer.appendChild(row);

    this.updateTrackOffsetDisplay(track);

  }



  moveTrack(track, direction) {

    const fromIdx = this.tracks.findIndex((t) => t.nodeId === track.nodeId);

    if (fromIdx < 0) return;



    // Track 0 (原曲參照軌) 固定在最頂部，不可移至其他位置

    const minIdx = (this.tracks[0] && this.tracks[0].meta.isOriginalReference) ? 1 : 0;

    const toIdx = fromIdx + direction;



    if (toIdx < minIdx || toIdx >= this.tracks.length) {

      return; // 已在最頂或最底

    }



    // 1. 交換陣列中的元素

    const [movedTrack] = this.tracks.splice(fromIdx, 1);

    this.tracks.splice(toIdx, 0, movedTrack);



    // 2. 移動 DOM 節點

    if (toIdx >= this.tracks.length - 1) {

      this.mixerTracksContainer.appendChild(movedTrack.rowEl);

    } else {

      const nextTrack = this.tracks[toIdx + 1];

      this.mixerTracksContainer.insertBefore(movedTrack.rowEl, nextTrack.rowEl);

    }



    // 3. 重新繪製波形確保渲染正確

    this.drawWaveform(movedTrack);

    this.drawWaveform(this.tracks[fromIdx]);



    // 4. 動態更新所有音軌的 ▲/▼ 按鈕啟用狀態

    this.updateTrackOrderButtons();



    this.showToast(`${direction < 0 ? "⬆️" : "⬇️"} 音軌 [${movedTrack.meta.displayName}] 已${direction < 0 ? "上移" : "下移"}`);

    

    // 5. 同步後端工程檔與持久化排序

    this.persistTrackOrder();

  }



  updateTrackOrderButtons() {

    const minIdx = (this.tracks[0] && this.tracks[0].meta.isOriginalReference) ? 1 : 0;

    for (let i = 0; i < this.tracks.length; i++) {

      const t = this.tracks[i];

      if (!t.rowEl) continue;

      const btnUp = t.rowEl.querySelector(".btn-track-move.btn-track-up");

      const btnDown = t.rowEl.querySelector(".btn-track-move.btn-track-down");

      if (btnUp) btnUp.disabled = (i <= minIdx);

      if (btnDown) btnDown.disabled = (i >= this.tracks.length - 1);

    }

  }



  async persistTrackOrder() {

    const jobId = this.currentJob ? this.currentJob.jobId : "";

    if (!jobId) return;



    const orderedNodeIds = this.tracks

      .filter((t) => !t.meta.isOriginalReference)

      .map((t) => t.nodeId);



    try {

      await fetch(`/api/jobs/${jobId}/tracks/reorder`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({ orderedNodeIds })

      });

    } catch (err) {

      console.warn("Persist track order error:", err);

    }

  }



  initTrackRowDragAndDrop(track, row) {

    if (track.meta.isOriginalReference) return;



    const handle = row.querySelector(".track-drag-handle");

    if (!handle) return;



    handle.addEventListener("dragstart", (e) => {

      e.dataTransfer.effectAllowed = "move";

      e.dataTransfer.setData("text/plain", track.nodeId);

      row.classList.add("track-dragging-row");

    });



    handle.addEventListener("dragend", () => {

      row.classList.remove("track-dragging-row");

      const targets = this.mixerTracksContainer.querySelectorAll(".drop-target-above, .drop-target-below");

      targets.forEach((el) => el.classList.remove("drop-target-above", "drop-target-below"));

    });



    row.addEventListener("dragover", (e) => {

      if (!e.dataTransfer.types.includes("text/plain")) return;

      e.preventDefault();

      e.dataTransfer.dropEffect = "move";



      const rect = row.getBoundingClientRect();

      const midY = rect.top + rect.height / 2;

      if (e.clientY < midY) {

        row.classList.add("drop-target-above");

        row.classList.remove("drop-target-below");

      } else {

        row.classList.add("drop-target-below");

        row.classList.remove("drop-target-above");

      }

    });



    row.addEventListener("dragleave", () => {

      row.classList.remove("drop-target-above", "drop-target-below");

    });



    row.addEventListener("drop", (e) => {

      if (!e.dataTransfer.types.includes("text/plain")) return;

      e.preventDefault();

      row.classList.remove("drop-target-above", "drop-target-below");



      const draggedNodeId = e.dataTransfer.getData("text/plain");

      if (!draggedNodeId || draggedNodeId === track.nodeId) return;



      const fromIdx = this.tracks.findIndex((t) => t.nodeId === draggedNodeId);

      let toIdx = this.tracks.findIndex((t) => t.nodeId === track.nodeId);

      if (fromIdx < 0 || toIdx < 0) return;



      const minIdx = (this.tracks[0] && this.tracks[0].meta.isOriginalReference) ? 1 : 0;

      const rect = row.getBoundingClientRect();

      const midY = rect.top + rect.height / 2;



      if (e.clientY < midY && toIdx > fromIdx) {

        toIdx--;

      } else if (e.clientY >= midY && toIdx < fromIdx) {

        toIdx++;

      }



      if (toIdx < minIdx) toIdx = minIdx;

      if (toIdx >= this.tracks.length) toIdx = this.tracks.length - 1;

      if (fromIdx === toIdx) return;



      const [draggedTrack] = this.tracks.splice(fromIdx, 1);

      this.tracks.splice(toIdx, 0, draggedTrack);



      if (toIdx >= this.tracks.length - 1) {

        this.mixerTracksContainer.appendChild(draggedTrack.rowEl);

      } else {

        const nextTrack = this.tracks[toIdx + 1];

        this.mixerTracksContainer.insertBefore(draggedTrack.rowEl, nextTrack.rowEl);

      }



      this.drawWaveform(draggedTrack);

      this.updateTrackOrderButtons();

      this.showToast(`↕️ 音軌 [${draggedTrack.meta.displayName}] 已重新排序`);

      this.persistTrackOrder();

    });

  }



  async deleteTrack(track) {

    const jobId = this.currentJob ? this.currentJob.jobId : (track.meta.jobId || "");

    if (!jobId) {

      this.showToast("⚠️ 找不到當前專案 ID");

      return;

    }



    try {

      this.showBusyOverlay(`正在刪除音軌 [${track.meta.displayName}]...`);

      const resp = await fetch(`/api/jobs/${jobId}/tracks/${encodeURIComponent(track.nodeId)}`, {

        method: "DELETE"

      });

      const data = await resp.json();

      if (!resp.ok) {

        throw new Error(data.error || "刪除音軌失敗");

      }



      // 1. 若該軌正在發聲，斷開 WebAudio 連接

      if (track.gainNode) {

        try { track.gainNode.disconnect(); } catch (e) {}

      }

      if (track.panNode) {

        try { track.panNode.disconnect(); } catch (e) {}

      }



      // 2. 從 this.tracks 中移除

      const idx = this.tracks.findIndex((t) => t.nodeId === track.nodeId);

      if (idx >= 0) {

        this.tracks.splice(idx, 1);

      }



      // 3. 從 checkedNodeIds 移除

      this.checkedNodeIds.delete(track.nodeId);

      this.updateCheckedTracksCount();



      // 4. 從 DOM 移除

      if (track.rowEl) {

        track.rowEl.style.transition = "all 0.25s ease";

        track.rowEl.style.opacity = "0";

        track.rowEl.style.transform = "translateX(-20px)";

        setTimeout(() => {

          track.rowEl.remove();

        }, 250);

      }



      // 5. 更新混音音量

      this.updateTrackGains();

      this.showToast(`🗑️ 已成功刪除音軌：${track.meta.displayName}`);

    } catch (err) {

      alert("刪除音軌失敗: " + err.message);

    } finally {

      this.hideBusyOverlay();

    }

  }



  showDragBadge(clientX, clientY, offsetSec) {

    const badge = document.getElementById("dragOffsetBadge");

    if (!badge) return;

    badge.style.display = "block";

    badge.style.left = `${clientX + 14}px`;

    badge.style.top = `${clientY - 30}px`;

    const ms = offsetSec * 1000;

    const sign = ms > 0.001 ? "+" : "";

    badge.textContent = `↔️ 平移: ${sign}${ms.toFixed(1)} ms`;

  }



  hideDragBadge() {

    const badge = document.getElementById("dragOffsetBadge");

    if (badge) badge.style.display = "none";

  }



  updateTrackOffsetDisplay(track) {

    if (!track.rowEl) return;

    const badge = track.rowEl.querySelector(".nudge-val-badge");

    if (!badge || badge.querySelector("input")) return;

    const ms = (track.offsetSec || 0) * 1000;

    const cleanNum = parseFloat(ms.toFixed(2));

    const sign = cleanNum > 0 ? "+" : "";

    const text = Math.abs(cleanNum) < 0.05 ? "0ms" : `${sign}${cleanNum}ms`;

    badge.textContent = text;

    badge.title = `目前平移量: ${sign}${cleanNum} ms (點擊手動輸入數值 / 滾輪微調 / 雙擊歸零)`;

  }



  setTrackOffset(track, offsetSec, syncBackend = true) {

    track.offsetSec = Math.round(offsetSec * 10000) / 10000;

    this.updateTrackOffsetDisplay(track);

    this.drawWaveform(track);

    this.renderTrackRegions(track);



    if (this.isPlaying) {

      const curPos = this.getCurrentTimeSec();

      this.stopPlayback();

      this.seekTo(curPos);

      this.startPlayback();

    }



    if (syncBackend) {

      this.persistTrackOffset(track);

    }

  }



  async persistTrackOffset(track) {

    const jobId = this.currentJob ? this.currentJob.jobId : (track.meta.jobId || "");

    if (!jobId) return;

    try {

      await fetch(`/api/jobs/${jobId}/tracks/${encodeURIComponent(track.nodeId)}/offset`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({ offsetSec: track.offsetSec || 0 })

      });

    } catch (err) {

      console.warn("Persist track offset error:", err);

    }

  }



  drawWaveform(track) {

    const canvas = track.canvas;

    if (!canvas || !canvas.parentElement) return;



    const rect = canvas.parentElement.getBoundingClientRect();

    const w = Math.max(320, Math.floor(rect.width || 600));

    const h = 58;

    canvas.width = w;

    canvas.height = h;



    const ctx = canvas.getContext("2d");

    const midY = h / 2;



    ctx.clearRect(0, 0, w, h);



    // 中心基準線

    ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";

    ctx.beginPath();

    ctx.moveTo(0, midY);

    ctx.lineTo(w, midY);

    ctx.stroke();



    // 直接從 WebAudio 解碼後的 AudioBuffer 取樣並做視覺峰值正規化，確保微細節軌道也能清楚看見瞬態波形

    const buf = track.audioBuffer;

    if (!buf || buf.length === 0) return;



    const totalDur = this.durationSec > 0 ? this.durationSec : buf.duration;

    const offsetSec = track.offsetSec || 0.0;

    const startX = Math.round((offsetSec / totalDur) * w);

    const trackWidth = Math.round((buf.duration / totalDur) * w);

    if (trackWidth <= 0) return;



    const ch0 = buf.getChannelData(0);

    const ch1 = buf.numberOfChannels > 1 ? buf.getChannelData(1) : ch0;

    const numBuckets = Math.max(10, Math.min(trackWidth, 450));

    const step = Math.max(1, Math.floor(ch0.length / numBuckets));



    const bucketPeaks = new Float32Array(numBuckets);

    let globalMax = 0.0001;



    for (let b = 0; b < numBuckets; b++) {

      const start = b * step;

      const end = Math.min(ch0.length, start + step);

      const stride = Math.max(1, Math.floor((end - start) / 64));

      let localMax = 0;

      for (let i = start; i < end; i += stride) {

        const v = Math.max(Math.abs(ch0[i]), Math.abs(ch1[i]));

        if (v > localMax) localMax = v;

      }

      bucketPeaks[b] = localMax;

      if (localMax > globalMax) globalMax = localMax;

    }



    ctx.fillStyle = track.meta.colorHex;

    const barWidth = trackWidth / numBuckets;



    for (let b = 0; b < numBuckets; b++) {

      const bx = startX + b * barWidth;

      if (bx + barWidth < 0 || bx > w) continue;

      const normAmp = Math.min(1.0, bucketPeaks[b] / globalMax);

      const barH = Math.max(2, normAmp * (h * 0.84));

      ctx.fillRect(bx, midY - barH / 2, Math.max(1.2, barWidth - 0.6), barH);

    }

  }



  updateTrackGains() {

    const anySolo = this.tracks.some((t) => t.solo && !t.hiddenByTree);

    const curTime = this.audioCtx ? this.audioCtx.currentTime : 0;

    const curPos = this.getCurrentTimeSec();



    for (const t of this.tracks) {

      const isAudible = !t.hiddenByTree && (anySolo ? t.solo && !t.mute : !t.mute);

      const sign = t.invertPhase ? -1.0 : 1.0;

      t.rowEl.classList.toggle("muted-effective", !isAudible);



      if (this.isPlaying) {

        this.scheduleTrackRegionGains(t, curTime, curPos);

      } else {

        t.gainNode.gain.value = isAudible ? t.volume * sign : 0.0;

      }

    }

  }



  clearAllSoloMute() {

    for (const t of this.tracks) {

      t.solo = false;

      t.mute = t.meta?.isOriginalReference ? true : false;

      t.invertPhase = false;

      t.rowEl?.querySelector(".m-btn.solo")?.classList.remove("active");

      const mBtn = t.rowEl?.querySelector(".m-btn.mute");

      if (mBtn) mBtn.classList.toggle("active", t.mute);

      t.rowEl?.querySelector(".m-btn.invert")?.classList.remove("active");

    }

    this.isNullTestActive = false;

    if (this.btnNullTest) {

      this.btnNullTest.classList.remove("active");

      this.btnNullTest.textContent = "Ø 反相抵消測試 (Null Test: OFF)";

    }

    this.updateTrackGains();

  }



  toggleNullTest() {

    this.isNullTestActive = !this.isNullTestActive;

    this.btnNullTest.classList.toggle("active", this.isNullTestActive);

    this.btnNullTest.textContent = this.isNullTestActive

      ? "Ø 反相抵消測試 (Null Test: ON — 原曲反相疊加中)"

      : "Ø 反相抵消測試 (Null Test: OFF)";



    const refTrack = this.tracks.find((t) => t.meta?.isOriginalReference);

    if (refTrack) {

      refTrack.mute = !this.isNullTestActive;

      refTrack.invertPhase = this.isNullTestActive;

      if (refTrack.rowEl) {

        const mBtn = refTrack.rowEl.querySelector(".m-btn.mute");

        if (mBtn) mBtn.classList.toggle("active", refTrack.mute);

        const invBtn = refTrack.rowEl.querySelector(".m-btn.invert");

        if (invBtn) invBtn.classList.toggle("active", refTrack.invertPhase);

      }

    }



    const resTrack = this.tracks.find((t) => t.nodeId.startsWith("STEM_19_RESIDUAL"));

    if (resTrack) {

      resTrack.mute = !this.isNullTestActive;

      const mBtn = resTrack.rowEl?.querySelector(".m-btn.mute");

      if (mBtn) mBtn.classList.toggle("active", resTrack.mute);

    }



    this.updateTrackGains();

  }



  togglePlayPause() {

    if (this.isPlaying) {

      this.pausePlayback();

    } else {

      this.startPlayback();

    }

  }



  getCurrentBpm() {
    // 優先讀取滑桿當前拉到的目標 BPM (即拉即生效！即使尚未點擊「⚡ 套用新拍速」，預拍小節與節拍器也 100% 立刻隨滑桿調快/調慢！)
    if (this.tempoSlider && parseInt(this.tempoSlider.value, 10) > 30) {
      return parseInt(this.tempoSlider.value, 10);
    }
    if (this.currentBpm && this.currentBpm > 30) return this.currentBpm;
    if (this.appliedBpm && this.appliedBpm > 30) return this.appliedBpm;
    if (this.originalBpm && this.originalBpm > 30) return this.originalBpm;
    return 120;
  }

  getAppliedAudioBpm() {
    if (this.appliedBpm && this.appliedBpm > 30) return this.appliedBpm;
    if (this.originalBpm && this.originalBpm > 30) return this.originalBpm;
    return 120;
  }



  playMetronomeClick(time, isAccent = false) {

    if (!this.audioCtx || this.audioCtx.state === "closed") return;

    try {

      const osc = this.audioCtx.createOscillator();

      const gain = this.audioCtx.createGain();



      // 第一拍重音為高頻清脆 Ping (1760Hz - A6)，其餘拍次為飽滿木質敲擊 Tok (880Hz - A5)

      const baseFreq = isAccent ? 1760 : 880;

      osc.type = "sine";

      osc.frequency.setValueAtTime(baseFreq, time);

      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.4, time + 0.035);



      const vol = isAccent ? 0.85 : 0.55;

      gain.gain.setValueAtTime(vol, time);

      gain.gain.exponentialRampToValueAtTime(0.0001, time + (isAccent ? 0.045 : 0.03));



      osc.connect(gain);

      gain.connect(this.masterGainNode || this.audioCtx.destination);



      osc.start(time);

      osc.stop(time + 0.05);

      this.activeSources.push(osc);

    } catch (err) {

      console.warn("節拍器發聲失敗:", err);

    }

  }



  flashMetroDot(isAccent, beatNumber = null) {

    if (!this.metroBeatIndicator) return;

    this.metroBeatIndicator.className = isAccent ? "metro-beat-indicator accent" : "metro-beat-indicator beat";

    if (beatNumber !== null) {

      this.metroBeatIndicator.textContent = beatNumber;

    }

    setTimeout(() => {

      if (this.metroBeatIndicator) {

        this.metroBeatIndicator.className = "metro-beat-indicator";

        this.metroBeatIndicator.textContent = "●";

      }

    }, 120);

  }



  startMetronomeScheduler(syncStartAt, startOffset, beatSec) {

    this.clearMetronome();



    let currentBeatIdx = Math.round(startOffset / beatSec);

    let nextBeatTime = syncStartAt;



    this.metronomeInterval = setInterval(() => {

      if (!this.isPlaying || !this.audioCtx) return;

      const lookaheadLimit = this.audioCtx.currentTime + 0.25;



      while (nextBeatTime < lookaheadLimit) {

        if (nextBeatTime >= this.audioCtx.currentTime - 0.03) {

          const measureBeat = ((currentBeatIdx % 4) + 4) % 4;

          const isAccent = (measureBeat === 0);

          this.playMetronomeClick(nextBeatTime, isAccent);



          const delayMs = Math.max(0, (nextBeatTime - this.audioCtx.currentTime) * 1000);

          const beatNum = measureBeat + 1;

          setTimeout(() => {

            if (this.isPlaying) {

              this.flashMetroDot(isAccent, beatNum);

            }

          }, delayMs);

        }

        nextBeatTime += beatSec;

        currentBeatIdx++;

      }

    }, 50);

  }



  clearMetronome() {

    if (this.metronomeInterval) {

      clearInterval(this.metronomeInterval);

      this.metronomeInterval = null;

    }

    if (this.countInTimeouts && this.countInTimeouts.length > 0) {

      for (const tid of this.countInTimeouts) clearTimeout(tid);

      this.countInTimeouts = [];

    }

    if (this.metroBeatIndicator) {

      this.metroBeatIndicator.className = "metro-beat-indicator";

      this.metroBeatIndicator.textContent = "●";

    }

  }



  startPlayback() {

    if (this.tracks.length === 0) return;

    this.ensureAudioContext();

    this.stopActiveSourcesOnly();

    this.clearMetronome();



    const maxPlayable = Math.max(0, this.durationSec - (this.leadTrimSec || 0));

    const offset = this.pauseOffsetSec >= maxPlayable ? 0 : this.pauseOffsetSec;

    this.pauseOffsetSec = offset;



    const bpm = this.getCurrentBpm();

    const beatSec = 60.0 / bpm;

    const hasCountIn = this.chkCountIn && this.chkCountIn.checked;

    const hasMetronome = this.chkMetronome && this.chkMetronome.checked;



    // 弱起拍（Pickup）進歌拍數設定：正拍(0), 搶半拍(0.5), 第4拍(1), 第3拍(2)

    const pickupBeats = (offset < 0.05 && hasCountIn && this.selCountInPickup)

      ? (parseFloat(this.selCountInPickup.value) || 0)

      : 0;



    let syncStartAt = this.audioCtx.currentTime + 0.04;

    let downbeatTime = syncStartAt;



    if (hasCountIn) {

      // ⏳ 前面空一小節 (4 拍預備拍)

      const countInStartAt = syncStartAt;

      const barSec = beatSec * 4;

      downbeatTime = countInStartAt + barSec;



      // 音樂進場發聲時間點：若為弱起 1 拍，則提早在第 4 拍發聲 (countInStartAt + 3 * beatSec)

      syncStartAt = downbeatTime - (pickupBeats * beatSec);



      for (let b = 0; b < 4; b++) {

        const clickTime = countInStartAt + b * beatSec;

        const isAccent = (b === 0);

        this.playMetronomeClick(clickTime, isAccent);



        const delayMs = Math.max(0, (clickTime - this.audioCtx.currentTime) * 1000);

        const beatNum = b + 1;

        const tid = setTimeout(() => {

          if (!this.isPlaying) return;

          this.flashMetroDot(isAccent, beatNum);

          const timecodeEl = document.getElementById("currentTimeText");

          if (timecodeEl) {

            if (pickupBeats > 0 && beatNum > (4 - Math.ceil(pickupBeats))) {

              timecodeEl.textContent = `⏳ 預拍 [${beatNum}/4] 🎵 進歌!`;

            } else {

              timecodeEl.textContent = `⏳ 預拍 [${beatNum}/4]`;

            }

          }

        }, delayMs);

        this.countInTimeouts.push(tid);

      }

    }



    this.startTimeCtx = syncStartAt - offset;

    const effectiveAudioStart = (this.leadTrimSec || 0) + offset;



    for (const t of this.tracks) {

      if (!t.audioBuffer) continue;

      const src = this.audioCtx.createBufferSource();

      src.buffer = t.audioBuffer;

      src.connect(t.panNode);



      const trackOffset = t.offsetSec || 0.0;

      const trackPlayhead = effectiveAudioStart;



      if (trackPlayhead >= trackOffset) {

        const bufOffset = trackPlayhead - trackOffset;

        if (bufOffset < t.audioBuffer.duration) {

          src.start(syncStartAt, bufOffset);

          this.activeSources.push(src);

          this.scheduleTrackRegionGains(t, syncStartAt, bufOffset);

        }

      } else {

        const delaySec = trackOffset - trackPlayhead;

        src.start(syncStartAt + delaySec, 0);

        this.activeSources.push(src);

        this.scheduleTrackRegionGains(t, syncStartAt + delaySec, 0);

      }

    }



    // 原曲母帶已作為 Track 0 納入 WebAudio 混音軌陣列 (由上方迴圈同步播放)



    this.updateTrackGains();

    this.isPlaying = true;

    this.btnPlayPause.textContent = "⏸ 暫停";

    this.btnPlayPause.classList.add("playing");



    if (hasMetronome) {

      const metroStartAt = hasCountIn ? downbeatTime : syncStartAt;

      this.startMetronomeScheduler(metroStartAt, offset, beatSec);

    }



    this.tickPlayhead();

  }



  pausePlayback() {

    if (!this.isPlaying) return;

    this.pauseOffsetSec = this.getCurrentTimeSec();

    this.stopActiveSourcesOnly();

    this.clearMetronome();

    this.isPlaying = false;

    this.btnPlayPause.textContent = "▶ 播放";

    this.btnPlayPause.classList.remove("playing");

  }



  stopPlayback() {

    this.stopActiveSourcesOnly();

    this.clearMetronome();

    this.isPlaying = false;

    this.pauseOffsetSec = 0;

    this.btnPlayPause.textContent = "▶ 播放";

    this.btnPlayPause.classList.remove("playing");

    this.updatePlayheadUi(0);

  }



  seekTo(targetSec) {

    const maxPlayable = Math.max(0, this.durationSec - (this.leadTrimSec || 0));

    const clamped = Math.max(0, Math.min(maxPlayable, targetSec));

    this.pauseOffsetSec = clamped;

    this.updatePlayheadUi(clamped);

    if (this.isPlaying) {

      this.startPlayback();

    }

  }



  stopActiveSourcesOnly() {

    if (this.rafId) {

      cancelAnimationFrame(this.rafId);

      this.rafId = null;

    }

    for (const s of this.activeSources) {

      try {

        s.stop();

        s.disconnect();

      } catch {}

    }

    this.activeSources = [];

  }



  getCurrentPlaybackTime() {

    return this.getCurrentTimeSec();

  }



  getCurrentTimeSec() {

    if (!this.isPlaying || !this.audioCtx) return this.pauseOffsetSec;

    const t = this.audioCtx.currentTime - this.startTimeCtx;

    if (t < this.pauseOffsetSec) {

      return this.pauseOffsetSec;

    }

    return Math.max(0, t);

  }



  tickPlayhead() {

    if (!this.isPlaying) return;

    const cur = this.getCurrentTimeSec();

    const maxPlayable = Math.max(0, this.durationSec - (this.leadTrimSec || 0));

    if (cur >= maxPlayable) {

      this.stopPlayback();

      return;

    }

    // 若在預拍期間，保留 ⏳ 預拍 [X/4] 視覺，不立即被時間碼數字刷掉

    const isCountingIn = this.audioCtx && (this.audioCtx.currentTime < this.startTimeCtx + this.pauseOffsetSec);

    if (!isCountingIn) {

      this.updatePlayheadUi(cur);

    }

    this.rafId = requestAnimationFrame(() => this.tickPlayhead());

  }



  updatePlayheadUi(sec) {

    const maxPlayable = Math.max(0, this.durationSec - (this.leadTrimSec || 0));

    const curTimeEl = document.getElementById("currentTimeText");

    const totalTimeEl = document.getElementById("totalTimeText");

    if (curTimeEl) curTimeEl.textContent = this.formatTime(sec);

    if (totalTimeEl) totalTimeEl.textContent = this.formatTime(maxPlayable);



    const globalSec = (this.leadTrimSec || 0) + sec;

    const pct = this.durationSec > 0 ? Math.min(100, (globalSec / this.durationSec) * 100) : 0;

    const scrubberProgress = document.getElementById("scrubberProgress");

    const scrubberHead = document.getElementById("scrubberHead");

    if (scrubberProgress) scrubberProgress.style.width = `${pct}%`;

    if (scrubberHead) scrubberHead.style.left = `${pct}%`;



    for (const t of this.tracks) {

      if (t.playheadEl) {

        t.playheadEl.style.left = `${pct}%`;

      }

    }

  }



  updatePlayheadPosition(sec) {

    this.updatePlayheadUi(sec);

  }



  updateCheckedTracksCount() {

    const count = this.checkedNodeIds ? this.checkedNodeIds.size : 0;

    if (this.selectedTracksCountText) {

      this.selectedTracksCountText.textContent = count;

    }

    const hasActiveJob = !!this.currentJob && count > 0;



    if (this.btnExportSelectedZip) {

      this.btnExportSelectedZip.disabled = !hasActiveJob;

      this.btnExportSelectedZip.innerHTML = `📥 已選 ZIP (<span id="selectedTracksCountText">${count}</span>)`;

      this.selectedTracksCountText = document.getElementById("selectedTracksCountText");

    }

    const hasCountIn = this.chkCountIn && this.chkCountIn.checked;

    const countInLabel = hasCountIn ? "+預" : "";

    if (this.btnExportMixdownWav) {

      this.btnExportMixdownWav.disabled = !hasActiveJob;

      this.btnExportMixdownWav.innerHTML = `🎚️ WAV (<span id="mixdownWavCountText">${count}${countInLabel}</span>)`; this.btnExportMixdownWav.title = `將已勾選的 ${count} 軌${hasCountIn ? "（含預拍1小節）" : ""}合併匯出為無損 WAV`;

      this.mixdownWavCountText = document.getElementById("mixdownWavCountText");

    }

    if (this.btnExportMixdownMp3) {

      this.btnExportMixdownMp3.disabled = !hasActiveJob;

      this.btnExportMixdownMp3.innerHTML = `🎵 MP3 (<span id="mixdownMp3CountText">${count}${countInLabel}</span>)`; this.btnExportMixdownMp3.title = `將已勾選的 ${count} 軌${hasCountIn ? "（含預拍1小節）" : ""}合併匯出為 320kbps MP3`;

      this.mixdownMp3CountText = document.getElementById("mixdownMp3CountText");

    }

  }



  selectAllTracks(isSelected) {

    if (!this.tracks || this.tracks.length === 0) return;

    if (isSelected) {

      for (const t of this.tracks) {

        if (t.meta?.isOriginalReference) continue;

        this.checkedNodeIds.add(t.nodeId);

        if (t.rowEl) {

          const chk = t.rowEl.querySelector(".track-select-chk");

          if (chk) chk.checked = true;

        }

      }

    } else {

      this.checkedNodeIds.clear();

      for (const t of this.tracks) {

        if (t.rowEl) {

          const chk = t.rowEl.querySelector(".track-select-chk");

          if (chk) chk.checked = false;

        }

      }

    }

    this.updateCheckedTracksCount();

  }



  async exportMixdown(format = "wav") {

    if (!this.currentJob || this.checkedNodeIds.size === 0) return;

    const isMp3 = format === "mp3";

    const targetBtn = isMp3 ? this.btnExportMixdownMp3 : this.btnExportMixdownWav;

    const origHtml = targetBtn ? targetBtn.innerHTML : "";

    if (targetBtn) {

      targetBtn.disabled = true;

      targetBtn.textContent = isMp3 ? "⏳ MP3 轉碼中..." : "⏳ WAV 混音中...";

    }



    const hasCountIn = this.chkCountIn && this.chkCountIn.checked;

    const pickupBeats = (hasCountIn && this.selCountInPickup) ? (parseFloat(this.selCountInPickup.value) || 0) : 0;

    const bpm = this.getCurrentBpm() || 120;

    const semitones = parseInt(this.pitchShiftSlider?.value || 0, 10) || (this.currentJob?.currentPitchShift || 0) || 0;

    const signText = semitones > 0 ? `+${semitones} 半音` : (semitones < 0 ? `${semitones} 半音` : "");



    this.showBusyOverlay(

      isMp3 ? "🎵 正在合併匯出 MP3..." : "🎚️ 正在合併匯出 WAV...",

      `正在將已選取的 ${this.checkedNodeIds.size} 條音軌${semitones !== 0 ? ` [${signText}]` : ""}${hasCountIn ? `（含 1 小節節拍器預拍，BPM: ${bpm}）` : ""}進行 32-bit Float 數位總線混音與編碼...`,

      45,

      "🎚️"

    );



    try {

      const mutedRanges = {};

      for (const t of this.tracks) {

        if (t.regions) {

          const mList = t.regions.filter((r) => r.muted).map((r) => ({ startSec: r.startSec, endSec: r.endSec }));

          if (mList.length > 0) {

            mutedRanges[t.nodeId] = mList;

          }

        }

      }

      const trackVolumes = {};

      for (const t of this.tracks) {

        trackVolumes[t.nodeId] = t.volume ?? 1.0;

      }

      const payload = {

        selectedNodes: Array.from(this.checkedNodeIds),

        format: format,

        mutedRanges: mutedRanges,

        trackVolumes: trackVolumes,

        trimStartSec: this.leadTrimSec || 0,

        hasCountIn: hasCountIn,

        pickupBeats: pickupBeats,

        bpm: bpm,

        semitones: semitones

      };

      const r = await fetch(`/api/jobs/${this.currentJob.jobId}/mixdown`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify(payload)

      });

      const d = await r.json();

      if (!r.ok) throw new Error(d.error || "合併混音失敗");

      if (d.url) {

        const a = document.createElement("a");

        a.href = d.url;

        a.download = d.fileName;

        document.body.appendChild(a);

        a.click();

        a.remove();

      }

    } catch (err) {

      alert(`合併匯出失敗: ${err.message}`);

    } finally {

      this.hideBusyOverlay();

      if (targetBtn) {

        targetBtn.disabled = false;

        targetBtn.innerHTML = origHtml;

      }

      this.updateCheckedTracksCount();

    }

  }



  async exportFullZip() {

    if (!this.currentJob) return;

    this.btnExportZip.disabled = true;

    this.btnExportZip.textContent = "⏳ 打包中...";

    this.showBusyOverlay("📦 正在打包全套分軌 ZIP...", "正在封裝 32-bit Float WAV + Reaper (.rpp) 工程檔...", 50, "📦");

    try {

      const r = await fetch(`/api/jobs/${this.currentJob.jobId}/export-zip`, { method: "POST" });

      const d = await r.json();

      if (d.zipUrl) {

        const a = document.createElement("a");

        a.href = d.zipUrl;

        a.download = d.fileName;

        a.click();

      }

    } finally {

      this.hideBusyOverlay();

      this.btnExportZip.disabled = false;



    if (this.btnSaveProject) this.btnSaveProject.disabled = false;

    if (this.btnSaveAsProject) this.btnSaveAsProject.disabled = false;

    if (this.btnSelectAllTracks) this.btnSelectAllTracks.disabled = false;

    if (this.btnClearAllTracks) this.btnClearAllTracks.disabled = false;

      this.btnExportZip.textContent = "📦 打包全軌 ZIP";

    }

  }



  async exportSelectedZip() {

    if (!this.currentJob || this.checkedNodeIds.size === 0) return;

    this.btnExportSelectedZip.disabled = true;

    this.btnExportSelectedZip.textContent = `⏳ 正在打包 ${this.checkedNodeIds.size} 軌...`;

    this.showBusyOverlay("📥 正在打包選取分軌 ZIP...", `正在封裝 ${this.checkedNodeIds.size} 條音軌與 Reaper 工程檔...`, 50, "📥");

    try {

      const payload = { selectedNodes: Array.from(this.checkedNodeIds) };

      const r = await fetch(`/api/jobs/${this.currentJob.jobId}/export-zip`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify(payload)

      });

      const d = await r.json();

      if (d.zipUrl) {

        const a = document.createElement("a");

        a.href = d.zipUrl;

        a.download = d.fileName;

        a.click();

      }

    } finally {

      this.hideBusyOverlay();

      this.btnExportSelectedZip.disabled = false;

      this.updateCheckedTracksCount();

    }

  }



  async openHistoryModal() {

    if (!this.historyModal) return;

    this.historyModal.classList.add("active");

    await this.renderHistoryList();

  }



  async renderHistoryList() {

    if (!this.historyListContainer) return;

    this.historyListContainer.innerHTML = `<div class="empty-history-text" style="padding: 20px; text-align: center; color: #94a3b8;">正在掃描本機已處理的專案...</div>`;



    try {

      const res = await fetch(`/api/projects/history?t=${Date.now()}`);

      const list = await res.json();

      if (!list || list.length === 0) {

        this.historyListContainer.innerHTML = `<div class="empty-history-text" style="padding: 20px; text-align: center; color: #94a3b8;">目前尚未有任何已分軌的歷史專案</div>`;

        return;

      }



      this.historyListContainer.innerHTML = "";

      for (const item of list) {

        const row = document.createElement("div");

        row.className = "history-item";

        const dateStr = new Date(item.createdAt).toLocaleString();

        row.innerHTML = `

          <div class="history-item-info">

            <div class="history-item-name" title="${item.originalFileName}">🎵 ${item.originalFileName}</div>

            <div class="history-item-meta">時間: ${dateStr} | 共 ${item.stemCount} 條已分離音軌</div>

          </div>

          <div class="history-item-actions">

            <button class="btn-load-item" data-id="${item.jobId}">⚡ 載入混音台</button>

            <button class="btn-delete-item" data-id="${item.jobId}" title="刪除此歷史專案與所有分軌檔案">🗑️ 刪除</button>

          </div>

        `;



        row.querySelector(".btn-load-item").addEventListener("click", async () => {

          this.closeHistoryModal();

          await this.loadHistoryProject(item.jobId);

        });



        row.querySelector(".btn-delete-item").addEventListener("click", async (e) => {

          e.stopPropagation();

          const confirmed = confirm(`確定要徹底刪除專案【${item.originalFileName}】嗎？\n此操作將永久清除該專案所有已分離的音軌檔案。`);

          if (!confirmed) return;



          const btnDel = row.querySelector(".btn-delete-item");

          btnDel.disabled = true;

          btnDel.textContent = "⏳...";



          try {

            const delRes = await fetch(`/api/projects/${item.jobId}`, { method: "DELETE" });

            if (!delRes.ok) {

              const errData = await delRes.json();

              throw new Error(errData.error || "刪除失敗");

            }

            row.style.transition = "all 0.3s ease";

            row.style.opacity = "0";

            row.style.transform = "translateX(30px)";

            setTimeout(() => {

              row.remove();

              if (this.historyListContainer.querySelectorAll(".history-item").length === 0) {

                this.historyListContainer.innerHTML = `<div class="empty-history-text" style="padding: 20px; text-align: center; color: #94a3b8;">目前尚未有任何已分軌的歷史專案</div>`;

              }

            }, 300);

          } catch (err) {

            alert("刪除專案失敗: " + err.message);

            btnDel.disabled = false;

            btnDel.textContent = "🗑️ 刪除";

          }

        });



        this.historyListContainer.appendChild(row);

      }

    } catch (err) {

      this.historyListContainer.innerHTML = `<div class="empty-history-text" style="color: #ef4444; padding: 20px; text-align: center;">載入失敗: ${err.message}</div>`;

    }

  }



  closeHistoryModal() {

    if (this.historyModal) {

      this.historyModal.classList.remove("active");

    }

  }



  async loadHistoryProject(jobId) {

    try {

      this.mixerTracksContainer.innerHTML = `<div class="empty-mixer-state">正在載入歷史專案 [${jobId}]...</div>`;

      const res = await fetch(`/api/projects/${jobId}/load?t=${Date.now()}`);

      if (!res.ok) throw new Error("找不到該歷史專案檔案");

      const job = await res.json();

      await this.loadJobIntoMixer(job);

    } catch (err) {

      alert("載入歷史專案失敗: " + err.message);

    }

  }



  stepPitchUi(delta) {

    if (!this.pitchShiftSlider) return;

    const cur = parseInt(this.pitchShiftSlider.value, 10) || 0;

    const next = Math.max(-6, Math.min(6, cur + delta));

    if (next !== cur) {

      this.pitchShiftSlider.value = next;

      this.updatePitchUiOnly(next);

    }

  }



  async handleManualKeyOverride(compositeVal) {

    if (!compositeVal || !this.currentJob) return;

    const [key, displayName] = compositeVal.split("|");

    if (!key || !displayName) return;



    this.currentJob.detectedKey = key;

    this.currentJob.detectedKeyDisplayName = displayName;



    if (this.detectedKeyBadge) {

      this.detectedKeyBadge.textContent = `原: ${this.formatShortKeyDisplay(key, displayName)} ▾`; this.detectedKeyBadge.title = `原調: ${displayName}（點擊修改）`;

    }



    const curPitch = parseInt(this.pitchShiftSlider?.value || "0", 10);

    this.updatePitchUiOnly(curPitch);



    this.showToast(`🎵 已手動校正原調為：${displayName}`);



    try {

      await fetch(`/api/jobs/${this.currentJob.jobId}/override-key`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({ key, displayName })

      });

      // 自動同步執行一次完整專案狀態存檔，確保 project_state.json 100% 同步

      await this.saveCurrentProject(true);

    } catch (err) {

      console.warn("Key override sync failed:", err);

    }

  }



  async handleManualBpmOverride() {

    if (!this.currentJob) return;

    const curVal = this.originalBpm || (this.currentJob.detectedBpm ? Math.round(this.currentJob.detectedBpm) : 120);

    const input = prompt(`請輸入此首歌曲的正確原始 BPM (當前為 ${curVal})：`, curVal);

    if (!input) return;

    const newBpm = parseFloat(input.trim());

    if (isNaN(newBpm) || newBpm < 30 || newBpm > 350) {

      alert("請輸入有效的 BPM 數值 (介於 30 ~ 350 之間)");

      return;

    }



    const roundedBpm = Math.round(newBpm * 10) / 10;

    this.originalBpm = roundedBpm;

    this.currentBpm = roundedBpm;

    this.currentJob.detectedBpm = roundedBpm;



    if (this.detectedBpmBadge) {

      this.detectedBpmBadge.textContent = `原: ${roundedBpm} ▾`; this.detectedBpmBadge.title = `原速: ${roundedBpm} BPM（點擊手動修改）`;

    }

    if (this.targetBpmBadge) {

      this.targetBpmBadge.textContent = "原速";

    }

    if (this.tempoSlider) {

      const minBpm = Math.max(40, Math.round(roundedBpm * 0.6));

      const maxBpm = Math.min(260, Math.round(roundedBpm * 1.5));

      this.tempoSlider.min = minBpm;

      this.tempoSlider.max = maxBpm;

      this.tempoSlider.value = roundedBpm;

    }

    if (this.tempoValueLabel) {

      this.tempoValueLabel.textContent = `${roundedBpm} BPM`;

    }



    this.showToast(`⚡ 已手動校正歌曲原速為：${roundedBpm} BPM，已永久保存！`);



    try {

      await fetch(`/api/jobs/${this.currentJob.jobId}/override-bpm`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({ bpm: roundedBpm })

      });

      // 自動同步執行一次完整專案狀態存檔，確保 project_state.json 100% 同步

      await this.saveCurrentProject(true);

    } catch (err) {

      console.warn("BPM override sync failed:", err);

    }

  }





  
  updateTempoUiOnly(val) {
    const origBpm = this.originalBpm || 120;
    const targetBpm = Math.max(40, Math.min(260, Math.round(val)));
    if (this.tempoSlider && parseInt(this.tempoSlider.value, 10) !== targetBpm) {
      this.tempoSlider.value = targetBpm;
    }
    if (this.tempoValueLabel) {
      this.tempoValueLabel.textContent = targetBpm + "BPM";
    }
    if (this.targetBpmBadge) {
      const ratio = targetBpm / origBpm;
      const isReset = Math.abs(ratio - 1.0) < 0.005;
      const pctDelta = Math.round((ratio - 1.0) * 100);
      const signText = pctDelta > 0 ? "+" + pctDelta + "%" : pctDelta + "%";
      this.targetBpmBadge.textContent = isReset ? "原速" : signText; this.targetBpmBadge.title = isReset ? "目標: 原速" : `目標: ${targetBpm} BPM (${signText})`;
    }

    // 即拉即生效：若當前播放中且開啟節拍器，立即切換為滑桿新拍速
    if (this.isPlaying && this.chkMetronome && this.chkMetronome.checked && this.audioCtx) {
      this.clearMetronome();
      const beatSec = 60.0 / targetBpm;
      this.startMetronomeScheduler(this.audioCtx.currentTime + 0.02, this.getCurrentTimeSec(), beatSec);
    }
  }

  stepTempoUi(delta) {
    if (!this.tempoSlider) return;
    const cur = parseInt(this.tempoSlider.value, 10) || Math.round(this.currentBpm || this.originalBpm || 120);
    const next = Math.max(40, Math.min(260, cur + delta));
    if (next !== cur) {
      this.tempoSlider.value = next;
      this.updateTempoUiOnly(next);
    }
  }

  calcTargetKeyName(origKey, semitones) {
    return this.calcTransposedKey(origKey, semitones);
  }

  pause() {
    this.pausePlayback();
  }

  updatePitchUiOnly(val) {

    if (this.pitchValueLabel) {

      this.pitchValueLabel.textContent = val === 0 ? "0半" : `${val > 0 ? "+" + val : val}半`; this.pitchValueLabel.title = val === 0 ? "0 半音 (原調)" : `${val > 0 ? "+" + val : val} 半音`;

    }

    if (this.targetKeyBadge && this.currentJob) {

      const orig = this.currentJob.detectedKey || "C Major";

      this.targetKeyBadge.textContent = val === 0 ? "原調" : this.formatShortTransposedKey(orig, val); this.targetKeyBadge.title = val === 0 ? "目標: 原調 (0 半音)" : `目標: ${this.calcTransposedKey(orig, val)}`;

    }

  }



  formatShortKeyDisplay(keyStr, fallbackDisplay = "") {
    const raw = (keyStr || fallbackDisplay || "").trim();
    if (!raw) return "--";
    const m = raw.match(/^([A-G][#b]?)\s+(Major|Minor)/i);
    if (m) {
      const enharmonic = { "D#": "Eb", "A#": "Bb", "G#": "Ab", "C#": "C#", "F#": "F#" };
      const root = enharmonic[m[1]] || m[1];
      const modeZh = m[2].toLowerCase() === "minor" ? "小" : "大";
      return `${root}${modeZh}`;
    }
    return raw.replace(/\s*\([^)]*\)/g, "").replace(/大調/g, "大").replace(/小調/g, "小").trim();
  }

  formatShortTransposedKey(origKey, semitones) {
    const pitches = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
    const shortPitches = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
    const parts = (origKey || "C Major").split(" ");
    const idx = pitches.findIndex((p) => p.toLowerCase() === (parts[0] || "C").toLowerCase());
    if (idx < 0) return origKey || "原調";
    const newIdx = ((idx + semitones) % 12 + 12) % 12;
    const modeZh = (parts[1] || "").toLowerCase() === "minor" ? "小調" : "大調";
    return `${shortPitches[newIdx]}${modeZh}`;
  }

  calcTransposedKey(origKey, semitones) {

    const pitches = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

    const zhPitches = ["C", "C# / Db", "D", "D# / Eb", "E", "F", "F# / Gb", "G", "G# / Ab", "A", "A# / Bb", "B"];

    const parts = origKey.split(" ");

    if (parts.length < 2) return origKey;

    const root = parts[0];

    const mode = parts[1];

    const idx = pitches.findIndex((p) => p.toLowerCase() === root.toLowerCase());

    if (idx < 0) return origKey;

    let newIdx = (idx + semitones) % 12;

    if (newIdx < 0) newIdx += 12;

    const modeZh = mode.toLowerCase() === "minor" ? "小調" : "大調";

    const sign = semitones > 0 ? `+${semitones}` : `${semitones}`;

    return `${zhPitches[newIdx]} ${modeZh} [${sign}]`;

  }



      // 安全下載並解碼單一音訊緩衝區（強制 no-store 絕不使用快取，自帶逾時與重試）
  async loadAudioBufferSafely(url, retries = 3) {
    const cleanUrl = url.split("?")[0];
    const fetchUrl = cleanUrl + "?t=" + Date.now() + "_" + Math.random().toString(36).substring(2, 8);
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 60000);
        const r = await fetch(fetchUrl, {
          cache: "no-store",
          headers: {
            "Pragma": "no-cache",
            "Cache-Control": "no-cache, no-store, must-revalidate"
          },
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        if (!r.ok) throw new Error("HTTP " + r.status);
        let buf = await r.arrayBuffer();
        const decoded = await this.audioCtx.decodeAudioData(buf);
        buf = null; // 立即脫鉤釋放傳輸 ArrayBuffer
        return decoded;
      } catch (err) {
        if (attempt >= retries) {
          console.error("[AudioLoad] ❌ 音訊載入失敗 (已重試 " + retries + " 次): " + url + ":", err);
          // 安全降級：建立一個安全最小替代緩衝區，杜絕整個分軌工作站拋出 createBuffer failed 彈窗崩潰
          try {
            console.warn("[AudioLoad] 為音軌建立安全降級最小靜音緩衝區:", url);
            return this.audioCtx.createBuffer(2, 44100, 44100);
          } catch {
            return null;
          }
        }
        await new Promise((res) => setTimeout(res, 300 * (attempt + 1)));
      }
    }
    return null;
  }

  // 平滑池化批次刷新所有分軌音訊（超強寬鬆容錯匹配 + 檔名回退匹配 + 詳細日誌）
  async batchRefreshTracksAudio(stems, onProgress = null) {
    const queue = [...stems];
    let completed = 0;
    const concurrency = 2;
    let failedCount = 0;

    const worker = async () => {
      while (queue.length > 0) {
        const stem = queue.shift();
        if (!stem) break;

        const stemFn = (stem.relativeUrl || stem.filePath || "").split(/[\/\\]/).pop().split("?")[0].toLowerCase();
        // 寬鬆比對：先比對 nodeId（忽略大小寫），若失敗則比對檔名
        const track = this.tracks.find((t) => {
          if (t.nodeId && stem.nodeId && t.nodeId.toLowerCase() === stem.nodeId.toLowerCase()) return true;
          const tFn = (t.meta?.relativeUrl || t.meta?.filePath || "").split(/[\/\\]/).pop().split("?")[0].toLowerCase();
          return tFn && stemFn && tFn === stemFn;
        });

        if (track) {
          track.meta.relativeUrl = stem.relativeUrl;
          const link = track.rowEl?.querySelector("a.act-link");
          if (link) link.href = stem.relativeUrl;

          const newBuffer = await this.loadAudioBufferSafely(stem.relativeUrl);
          if (newBuffer) {
            track.audioBuffer = newBuffer;
            try { this.drawWaveform(track); } catch {}
            console.log("[DAW] ✅ 音軌解碼與緩衝區更新成功: [" + track.nodeId + "] (時長: " + newBuffer.duration.toFixed(2) + "s)");
          } else {
            failedCount++;
            console.error("[DAW] ❌ 音軌緩衝區下載/解碼失敗: [" + track.nodeId + "] URL: " + stem.relativeUrl);
          }
        } else {
          console.warn("[DAW] ⚠️ 在 tracks 列表中找不到匹配的音軌: stem.nodeId=" + stem.nodeId + ", 檔名=" + stemFn);
        }

        completed++;
        if (onProgress) {
          onProgress(completed, stems.length, stem);
        }
      }
    };

    const workers = [];
    const poolSize = Math.min(concurrency, stems.length);
    for (let i = 0; i < poolSize; i++) {
      workers.push(worker());
    }
    await Promise.all(workers);

    if (failedCount > 0) {
      console.warn("[DAW] ⚠️ 批次刷新共有 " + failedCount + " 條軌道載入失敗，建議點擊「🔄 重新載入專案」進行完整還原");
    }
  }



  async applyPitchShift(semitones) {

    if (!this.currentJob) return;

    semitones = Math.max(-6, Math.min(6, semitones));

    if (this.pitchShiftSlider) this.pitchShiftSlider.value = semitones;

    this.updatePitchUiOnly(semitones);



    const wasPlaying = this.isPlaying;

    const curPos = this.getCurrentTimeSec();

    this.pausePlayback();



    const bannerStage = document.getElementById("progressStageTag");

    const bannerTitle = document.getElementById("progressTitleText");

    const bannerSub = document.getElementById("progressSubText");



    const signText = semitones > 0 ? `+${semitones}` : `${semitones}`;

    if (bannerStage) bannerStage.textContent = "PITCH SHIFT";

    if (bannerTitle) bannerTitle.textContent = `[Phase-Vocoder] 正在執行多軌神經變調 (${signText} 半音)...`;

    if (bannerSub) bannerSub.textContent = "鼓組自動繞過保留衝擊力，人聲鎖定共振峰，伴奏和弦高保真變調";



    if (this.btnApplyPitch) {

      this.btnApplyPitch.disabled = true;

      this.btnApplyPitch.textContent = "⏳ 處理";

    }



    const overlayTitle = semitones === 0 ? "⟲ 正在恢復原調..." : `⚡ 正在進行多軌音訊變調 (${signText} 半音)...`;

    const overlaySub = semitones === 0

      ? "正在重新載入與解碼原始音訊軌道..."

      : "鼓組原音保留衝擊力，人聲與樂器 Phase-Vocoder 高保真變調中...";

    this.showBusyOverlay(overlayTitle, overlaySub, 5, "🎵");



    try {

      const targetBpm = this.currentBpm || (this.tempoSlider ? parseInt(this.tempoSlider.value, 10) : this.originalBpm) || 120;

      const originalBpm = this.originalBpm || (this.currentJob?.detectedBpm ? Math.round(this.currentJob.detectedBpm) : targetBpm);



      // 1. 後端變調運算 (API 請求隔離)

      let data;
      try {
        let res;
        try {
          res = await fetch(`/api/jobs/${this.currentJob.jobId}/pitch-shift`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ semitones, targetBpm, originalBpm })
          });
        } catch (netErr) {
          throw new Error(`無法連線至本機伺服器 (請確認 Visual Studio / 後端已正常啟動): ${netErr.message}`);
        }
        let jsonPayload = null;
        try { jsonPayload = await res.json(); } catch {}
        if (!res.ok) throw new Error(jsonPayload?.error || `後端伺服器回應異常 (HTTP ${res.status})`);
        data = jsonPayload || {};
      } catch (postErr) {
        throw new Error(`變調請求失敗: ${postErr.message}`);
      }



      // 2. 後端運算成功，立即固化狀態與徽章，確保狀態不丟失

      if (this.targetKeyBadge) {

        const origKeyForTarget = this.currentJob?.detectedKey || this.detectedKey || "C Major";
        this.targetKeyBadge.textContent = semitones === 0
          ? "原調"
          : this.formatShortTransposedKey(origKeyForTarget, semitones);
        this.targetKeyBadge.title = semitones === 0
          ? "目標: 原調 (0)"
          : `目標: ${this.calcTargetKeyName(origKeyForTarget, semitones)} (${signText})`;

      }

      if (this.currentJob) {

        this.currentJob.stems = data.stems;

        this.currentJob.currentPitchShift = semitones;

      }



      // 3. 前端音訊緩衝區平滑批次刷新 (池化並發 3 + 重試，絕不拋出假報錯)

      this.updateBusyOverlayProgress(85, "正在刷新混音盤音訊...", "平滑載入分軌 (0/21)...");

      try {

        await this.batchRefreshTracksAudio(data.stems, (done, total) => {

          const pct = 85 + Math.round((done / total) * 12);

          this.updateBusyOverlayProgress(pct, `正在刷新混音盤音訊 (${done}/${total})...`, "平滑重載中，保護瀏覽器網路池...");

        });

      } catch (loadErr) {

        console.warn("[applyPitchShift] 分軌重整異常:", loadErr);

      }



      // 4. 確保所有音軌波形重新繪製

      for (const track of this.tracks) {

        this.drawWaveform(track);

      }

      // 確保原曲母帶 (TRACK_00_ORIGINAL) 嚴格保持靜音，防止原調母帶疊加混入
      const origTrack = this.tracks.find(t => t.nodeId === 'TRACK_00_ORIGINAL' || t.meta?.isOriginalReference);
      if (origTrack) {
        origTrack.mute = true;
        origTrack.solo = false;
        origTrack.rowEl?.querySelector('.m-btn.mute')?.classList.add('active');
        origTrack.rowEl?.querySelector('.m-btn.solo')?.classList.remove('active');
      }
      this.updateTrackGains();




      if (bannerStage) bannerStage.textContent = "READY";

      if (bannerTitle) bannerTitle.textContent = `音訊調性調整完成: ${signText} 半音`;

      if (bannerSub) bannerSub.textContent = "可隨時拉動滑桿或點擊「⟲ 恢復原調」即時切換";



      this.pauseOffsetSec = Math.min(curPos, this.durationSec);

      this.updatePlayheadUi(this.pauseOffsetSec);



      if (wasPlaying) {

        this.startPlayback();

      }

      try {

        await this.saveCurrentProject(true);

      } catch {}

    } catch (err) {

      alert(`變調失敗: ${err.message}`);

    } finally {

      this.hideBusyOverlay();

      if (this.btnApplyPitch) {

        this.btnApplyPitch.disabled = false;

        this.btnApplyPitch.textContent = "⚡套用";

      }

    }

  }



  async applyTempoShift(targetBpm) {

    if (!this.currentJob) return;

    const origBpm = this.originalBpm || 120;

    targetBpm = Math.max(40, Math.min(260, targetBpm));

    if (this.tempoSlider) this.tempoSlider.value = targetBpm;

    this.updateTempoUiOnly(targetBpm);



    const ratio = targetBpm / origBpm;

    const isReset = Math.abs(ratio - 1.0) < 0.005;



    const wasPlaying = this.isPlaying;

    const curPos = this.getCurrentTimeSec();

    this.pausePlayback();



    const bannerStage = document.getElementById("progressStageTag");

    const bannerTitle = document.getElementById("progressTitleText");

    const bannerSub = document.getElementById("progressSubText");



    const pctDelta = Math.round((ratio - 1.0) * 100);

    const signText = pctDelta > 0 ? `+${pctDelta}%` : `${pctDelta}%`;

    if (bannerStage) bannerStage.textContent = "TIME STRETCH";

    if (bannerTitle) bannerTitle.textContent = `[Time-Stretch] 正在調整全曲拍速至 ${targetBpm} BPM (${ratio.toFixed(2)}x)...`;

    if (bannerSub) bannerSub.textContent = "高階 WSOLA 演算法無損變速，保持音高、打擊感與音質絕對不變";



    if (this.btnApplyTempo) {

      this.btnApplyTempo.disabled = true;

      this.btnApplyTempo.textContent = "⏳ 處理";

    }



    const overlayTitle = isReset ? "⟲ 正在恢復原速..." : `⚡ 正在進行 21 軌時間軸變速 (${targetBpm} BPM)...`;

    const overlaySub = isReset

      ? "正在重新載入與解碼原始速度音訊軌道..."

      : "WSOLA 演算法無損變速處理中，保持音質與打擊感不變...";

    this.showBusyOverlay(overlayTitle, overlaySub, 5, "⚡");



    try {

      const currentPitch = (typeof this.currentJob?.currentPitchShift === "number")

        ? this.currentJob.currentPitchShift

        : (this.pitchShiftSlider ? parseInt(this.pitchShiftSlider.value, 10) : 0);



      // 1. 後端時間軸變速運算 (API 請求隔離)

      let data;
      try {
        let res;
        try {
          res = await fetch(`/api/jobs/${this.currentJob.jobId}/time-stretch`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              targetBpm,
              tempoRatio: ratio,
              originalBpm: origBpm,
              pitchShiftSemitones: currentPitch
            })
          });
        } catch (netErr) {
          throw new Error(`無法連線至本機伺服器 (請確認 Visual Studio / 後端已正常啟動): ${netErr.message}`);
        }
        let jsonPayload = null;
        try { jsonPayload = await res.json(); } catch {}
        if (!res.ok) throw new Error(jsonPayload?.error || `後端伺服器回應異常 (HTTP ${res.status})`);
        data = jsonPayload || {};
      } catch (postErr) {
        throw new Error(`時間軸變速請求失敗: ${postErr.message}`);
      }



      // 2. 後端運算成功，立即更新狀態與徽章，保證狀態不丟失

      if (this.currentJob) {

        this.currentJob.stems = data.stems;

        this.currentJob.currentTempoRatio = ratio;

        this.currentJob.targetBpm = targetBpm;

      }

      this.currentBpm = targetBpm;
      this.appliedBpm = isReset ? origBpm : targetBpm;

      if (this.targetBpmBadge) {

        this.targetBpmBadge.textContent = isReset ? "原速" : signText; this.targetBpmBadge.title = isReset ? "目標: 原速" : `目標: ${targetBpm} BPM (${signText})`;

      }



      // 3. 前端音訊緩衝區平滑批次刷新 (池化並發 3 + 重試，絕不拋出假報錯)

      this.updateBusyOverlayProgress(85, "正在刷新混音盤音訊...", "平滑載入分軌 (0/21)...");

      try {

        await this.batchRefreshTracksAudio(data.stems, (done, total) => {

          const pct = 85 + Math.round((done / total) * 12);

          this.updateBusyOverlayProgress(pct, `正在刷新混音盤音訊 (${done}/${total})...`, "平滑重載中，保護瀏覽器網路池...");

        });

      } catch (loadErr) {

        console.warn("[applyTempoShift] 分軌重整異常:", loadErr);

      }



      // 4. 重新計算歌曲總長度 (變速後長度改變)

      let maxDur = 0;

      for (const t of this.tracks) {

        if (t.audioBuffer && t.audioBuffer.duration > maxDur) {

          maxDur = t.audioBuffer.duration;

        }

      }

      if (maxDur > 0) {

        this.durationSec = maxDur;

        const totalTimeEl = document.getElementById("totalTimeText");

        if (totalTimeEl) totalTimeEl.textContent = this.formatTime(this.durationSec);

      }



      // 5. 確保所有音軌波形重新繪製

      for (const track of this.tracks) {

        this.drawWaveform(track);

      }

      // 確保原曲母帶 (TRACK_00_ORIGINAL) 嚴格保持靜音，防止原調母帶疊加混入
      const origTrack = this.tracks.find(t => t.nodeId === 'TRACK_00_ORIGINAL' || t.meta?.isOriginalReference);
      if (origTrack) {
        origTrack.mute = true;
        origTrack.solo = false;
        origTrack.rowEl?.querySelector('.m-btn.mute')?.classList.add('active');
        origTrack.rowEl?.querySelector('.m-btn.solo')?.classList.remove('active');
      }
      this.updateTrackGains();




      if (bannerStage) bannerStage.textContent = "READY";

      if (bannerTitle) bannerTitle.textContent = `拍速調整完成: ${targetBpm} BPM`;

      if (bannerSub) bannerSub.textContent = "可隨時拉動滑桿或點擊「⟲ 恢復原速」即時切換";



      // 縮放播放位置以保持音樂的相對進度

      const newPos = isReset ? curPos : curPos / ratio;

      this.pauseOffsetSec = Math.min(newPos, this.durationSec);

      this.updatePlayheadUi(this.pauseOffsetSec);



      if (wasPlaying) {

        this.startPlayback();

      }

      try {

        await this.saveCurrentProject(true);

      } catch {}

    } catch (err) {

      alert(`變速失敗: ${err.message}`);

    } finally {

      this.hideBusyOverlay();

      if (this.btnApplyTempo) {

        this.btnApplyTempo.disabled = false;

        this.btnApplyTempo.textContent = "⚡套用";

      }

    }

  }



  // ============================================================

  setToolMode(mode) {

    this.currentTool = mode;

    document.body.classList.remove("tool-mode-scissors", "tool-mode-mute", "tool-mode-drag");

    if (mode === "scissors") document.body.classList.add("tool-mode-scissors");

    if (mode === "mute") document.body.classList.add("tool-mode-mute");

    if (mode === "drag") document.body.classList.add("tool-mode-drag");



    if (this.btnToolPointer) this.btnToolPointer.classList.toggle("active", mode === "pointer");

    if (this.btnToolDrag) this.btnToolDrag.classList.toggle("active", mode === "drag");

    if (this.btnToolScissors) this.btnToolScissors.classList.toggle("active", mode === "scissors");

    if (this.btnToolMute) this.btnToolMute.classList.toggle("active", mode === "mute");

  }



  splitTrackRegion(track, splitSec) {

    if (!track.regions) return;

    const maxDur = (track.audioBuffer ? track.audioBuffer.duration : this.durationSec) || this.durationSec;

    if (splitSec <= 0.02 || splitSec >= maxDur - 0.02) return;



    const targetIdx = track.regions.findIndex((r) => r.startSec < splitSec && splitSec < r.endSec);

    if (targetIdx < 0) return;



    const r = track.regions[targetIdx];

    if (splitSec - r.startSec < 0.02 || r.endSec - splitSec < 0.02) return;



    const r1 = {

      id: track.nextRegionId++,

      startSec: r.startSec,

      endSec: splitSec,

      muted: r.muted

    };

    const r2 = {

      id: track.nextRegionId++,

      startSec: splitSec,

      endSec: r.endSec,

      muted: r.muted

    };



    track.regions.splice(targetIdx, 1, r1, r2);

    this.renderTrackRegions(track);



    if (this.isPlaying) {

      this.scheduleTrackRegionGains(track, this.audioCtx.currentTime, this.getCurrentTimeSec());

    }

  }



  toggleRegionMute(track, regionId) {

    const reg = track.regions ? track.regions.find((r) => r.id === regionId) : null;

    if (!reg) return;

    reg.muted = !reg.muted;

    this.renderTrackRegions(track);



    if (this.isPlaying) {

      this.scheduleTrackRegionGains(track, this.audioCtx.currentTime, this.getCurrentTimeSec());

    }

  }



  deleteTrackRegion(track, regionId) {

    // 預設剪除片段時進行漣漪貼齊 (Ripple Cut)

    this.rippleDeleteTrackRegion(track, regionId);

  }



  rippleCutTrackBuffer(track, startSec, endSec) {

    const oldBuf = track.audioBuffer;

    if (!oldBuf) return 0;



    const sr = oldBuf.sampleRate;

    const startSample = Math.max(0, Math.floor(startSec * sr));

    const endSample = Math.min(oldBuf.length, Math.floor(endSec * sr));

    if (endSample <= startSample) return 0;



    const cutSamples = endSample - startSample;

    const cutDuration = cutSamples / sr;

    const newLen = Math.max(0, oldBuf.length - cutSamples);



    const newBuf = this.audioCtx.createBuffer(oldBuf.numberOfChannels, newLen, sr);

    for (let ch = 0; ch < oldBuf.numberOfChannels; ch++) {

      const oldData = oldBuf.getChannelData(ch);

      const newData = newBuf.getChannelData(ch);

      if (startSample > 0) {

        newData.set(oldData.subarray(0, startSample), 0);

      }

      if (endSample < oldBuf.length) {

        newData.set(oldData.subarray(endSample), startSample);

      }

    }



    track.audioBuffer = newBuf;

    return cutDuration;

  }



  async rippleDeleteTrackRegion(track, regionId) {

    if (!track.regions || track.regions.length === 0) return;

    const regIdx = track.regions.findIndex((r) => r.id === regionId);

    if (regIdx < 0) return;



    const targetReg = track.regions[regIdx];

    const cutStartSec = targetReg.startSec;

    const cutEndSec = targetReg.endSec;

    const cutDuration = cutEndSec - cutStartSec;

    if (cutDuration <= 0.001) return;



    const wasPlaying = this.isPlaying;

    const curPlayPos = this.getCurrentTimeSec();



    // 1. 在 WebAudio AudioBuffer 進行漣漪剪除並緊縮資料

    const actualCutDuration = this.rippleCutTrackBuffer(track, cutStartSec, cutEndSec);



    // 2. 更新 track.regions：移除被切除的 region，並將其後面的所有 region 往前平移 actualCutDuration

    track.regions.splice(regIdx, 1);

    for (let i = regIdx; i < track.regions.length; i++) {

      const reg = track.regions[i];

      reg.startSec = Math.max(0, reg.startSec - actualCutDuration);

      reg.endSec = Math.max(reg.startSec, reg.endSec - actualCutDuration);

    }



    // 若沒有任何 region 了，補一個預設涵蓋新音訊長度的 region

    if (track.regions.length === 0 && track.audioBuffer) {

      track.regions.push({

        id: track.nextRegionId++,

        startSec: 0,

        endSec: track.audioBuffer.duration,

        muted: false

      });

    }



    // 3. 立即重繪該軌波形與 Region 覆蓋層

    this.drawWaveform(track);

    this.renderTrackRegions(track);



    // 4. 若當前正在播放，更新播放源位置

    if (wasPlaying) {

      this.stopPlayback();

      const newPos = curPlayPos > cutEndSec

        ? curPlayPos - actualCutDuration

        : (curPlayPos >= cutStartSec ? cutStartSec : curPlayPos);

      this.seekTo(Math.max(0, newPos));

      this.startPlayback();

    }



    this.showToast(`✂️⏩ 已剪除片段 [${this.formatTime(cutStartSec)} ~ ${this.formatTime(cutEndSec)}]，後方音訊已自動往前貼齊！`);



    // 5. 非同步通知後端持久化寫入磁碟 WAV、更新 metrics 與 Reaper 工程

    const jobId = this.currentJob ? this.currentJob.jobId : (track.meta.jobId || "");

    if (jobId) {

      try {

        const resp = await fetch(`/api/jobs/${jobId}/tracks/${encodeURIComponent(track.nodeId)}/ripple-cut`, {

          method: "POST",

          headers: { "Content-Type": "application/json" },

          body: JSON.stringify({ startSec: cutStartSec, endSec: cutEndSec })

        });

        const resData = await resp.json();

        if (resp.ok && resData.newDurationSeconds) {

          track.meta.durationSeconds = resData.newDurationSeconds;

          if (resData.peakDbFs !== undefined) track.meta.peakDbFs = resData.peakDbFs;

          if (resData.rmsDbFs !== undefined) track.meta.rmsDbFs = resData.rmsDbFs;

          const metaEl = track.rowEl ? track.rowEl.querySelector(".track-meta") : null;

          if (metaEl) {

            metaEl.textContent = `Peak: ${track.meta.peakDbFs} dB | RMS: ${track.meta.rmsDbFs} dB ${track.meta.fromCache ? "⚡Cache" : ""}`;

          }

        }

      } catch (err) {

        console.warn("Ripple cut backend sync error:", err);

      }

    }

  }



  renderTrackRegions(track) {

    if (!track.regionsOverlayEl) return;

    track.regionsOverlayEl.innerHTML = "";

    const totalDur = this.durationSec > 0 ? this.durationSec : (track.audioBuffer ? track.audioBuffer.duration : 1.0);

    const offsetSec = track.offsetSec || 0.0;



    for (const r of track.regions) {

      const leftPct = ((r.startSec + offsetSec) / totalDur) * 100;

      const widthPct = ((r.endSec - r.startSec) / totalDur) * 100;



      const el = document.createElement("div");

      el.className = `clip-region ${r.muted ? "clip-muted" : ""}`;

      el.style.left = `${leftPct}%`;

      el.style.width = `${widthPct}%`;



      let inner = "";

      if (r.muted) {

        inner += `<div class="clip-badge-mute">🔇 MUTED</div>`;

      }



      inner += `

        <div class="clip-action-pill">

          <button class="clip-pill-btn btn-clip-ripple" title="剪除此片段並將後面音訊自動往前平移貼齊 (Ripple Cut / 漣漪貼齊)">⏩ 剪除貼齊</button>

          <button class="clip-pill-btn btn-clip-toggle-mute" title="${r.muted ? "取消消音" : "消音此段"}">${r.muted ? "🔊" : "🔇"}</button>

          <button class="clip-pill-btn btn-clip-del" title="剪除此段並往前貼齊 (Ripple Cut)">🗑️</button>

        </div>

      `;



      el.innerHTML = inner;



      const btnRipple = el.querySelector(".btn-clip-ripple");

      const btnToggleMute = el.querySelector(".btn-clip-toggle-mute");

      const btnDel = el.querySelector(".btn-clip-del");



      if (btnRipple) {

        btnRipple.addEventListener("click", (e) => {

          e.stopPropagation();

          this.rippleDeleteTrackRegion(track, r.id);

        });

      }

      if (btnToggleMute) {

        btnToggleMute.addEventListener("click", (e) => {

          e.stopPropagation();

          this.toggleRegionMute(track, r.id);

        });

      }

      if (btnDel) {

        btnDel.addEventListener("click", (e) => {

          e.stopPropagation();

          this.rippleDeleteTrackRegion(track, r.id);

        });

      }



      track.regionsOverlayEl.appendChild(el);

    }

  }



  resetAllClips() {

    for (const t of this.tracks) {

      t.regions = [{

        id: 1,

        startSec: 0,

        endSec: this.durationSec,

        muted: false

      }];

      t.nextRegionId = 2;

      t.offsetSec = 0.0;

      this.updateTrackOffsetDisplay(t);

      this.drawWaveform(t);

      this.renderTrackRegions(t);

      if (this.isPlaying) {

        this.scheduleTrackRegionGains(t, this.audioCtx.currentTime, this.getCurrentTimeSec());

      }

    }

  }



  scheduleTrackRegionGains(t, syncStartAt, offset) {

    if (!t.regions || t.regions.length === 0 || !t.gainNode) return;

    const anySolo = this.tracks.some((x) => x.solo && !x.hiddenByTree);

    const isAudible = !t.hiddenByTree && (anySolo ? t.solo && !t.mute : !t.mute);

    const sign = t.invertPhase ? -1.0 : 1.0;

    const baseGain = isAudible ? t.volume * sign : 0.0;



    const param = t.gainNode.gain;

    param.cancelScheduledValues(syncStartAt);



    let currentRegionMuted = false;

    for (const r of t.regions) {

      if (r.startSec <= offset && offset < r.endSec) {

        currentRegionMuted = r.muted;

        break;

      }

    }

    const initialGain = currentRegionMuted ? 0.0 : baseGain;

    param.setValueAtTime(initialGain, syncStartAt);



    for (const r of t.regions) {

      if (r.endSec <= offset) continue;



      const regionStartCtx = syncStartAt + Math.max(0, r.startSec - offset);

      const regionEndCtx = syncStartAt + Math.max(0, r.endSec - offset);



      const targetVal = r.muted ? 0.0 : baseGain;



      if (r.startSec > offset) {

        param.setValueAtTime(param.value, regionStartCtx);

        param.linearRampToValueAtTime(targetVal, regionStartCtx + 0.003);

      }

      if (r.muted && r.endSec > offset) {

        param.setValueAtTime(0.0, regionEndCtx);

        param.linearRampToValueAtTime(baseGain, regionEndCtx + 0.003);

      }

    }

  }



  // ============================================================

  // 💾 另存專案 (Save Project As)

  // ============================================================

  openSaveAsModal() {

    if (!this.currentJob) {

      alert("請先載入或上傳一個分軌專案！");

      return;

    }

    const baseName = this.currentJob.originalFileName || this.currentJob.jobId || "專案";

    const defaultName = `${baseName} (修剪副本)`;

    if (this.saveAsProjectNameInput) {

      this.saveAsProjectNameInput.value = defaultName;

    }

    if (this.saveAsModal) {

      this.saveAsModal.classList.add("active");

    }

    setTimeout(() => {

      if (this.saveAsProjectNameInput) {

        this.saveAsProjectNameInput.focus();

        this.saveAsProjectNameInput.select();

      }

    }, 100);

  }



  closeSaveAsModal() {

    if (this.saveAsModal) {

      this.saveAsModal.classList.remove("active");

    }

  }



  collectTrackStates() {

    const trackStates = {};

    for (const t of this.tracks) {

      trackStates[t.nodeId] = {

        regions: (t.regions || []).map((r) => ({

          id: r.id,

          startSec: Number(r.startSec.toFixed(3)),

          endSec: Number(r.endSec.toFixed(3)),

          muted: !!r.muted

        })),

        volume: typeof t.volume === "number" ? Number(t.volume.toFixed(2)) : 1.0,

        pan: typeof t.pan === "number" ? Number(t.pan.toFixed(2)) : 0.0,

        mute: !!t.mute,

        solo: !!t.solo,

        invertPhase: !!t.invertPhase,

        offsetSec: typeof t.offsetSec === "number" ? Number(t.offsetSec.toFixed(4)) : 0.0

      };

    }



    const currentMode = this.modeSelect ? this.modeSelect.value : (this.currentJob?.activeMode || "BitAccurateResidual");

    const curPitch = this.pitchShiftSlider ? parseInt(this.pitchShiftSlider.value, 10) : (this.currentJob?.currentPitchShift || 0);

    const curBpm = this.tempoSlider ? parseInt(this.tempoSlider.value, 10) : (this.currentBpm || this.originalBpm || 120);

    const origBpm = this.originalBpm || (this.currentJob?.detectedBpm ? Math.round(this.currentJob.detectedBpm) : curBpm);

    const initialBpm = this.currentJob?.initialBpm || origBpm;



    const origKey = this.currentJob?.detectedKey || "D Major";

    const origKeyDisplay = this.currentJob?.detectedKeyDisplayName || "D 大調 (D Major)";

    const initialKey = this.currentJob?.initialKey || origKey;

    const initialKeyDisplay = this.currentJob?.initialKeyDisplayName || origKeyDisplay;



    const leadTrimSec = typeof this.leadTrimSec === "number" ? Number(this.leadTrimSec.toFixed(4)) : 0.0;

    const isLeadTrimmed = leadTrimSec > 0;

    const trackOrder = this.tracks.map(t => t.nodeId);



    return {

      version: 2,

      updatedAt: new Date().toISOString(),

      projectId: this.currentJob?.jobId || "",

      projectName: this.currentJob?.originalFileName || "",

      // 1. 原始規格 (初次偵測基準)

      initial: {

        bpm: initialBpm,

        key: initialKey,

        keyDisplayName: initialKeyDisplay

      },

      // 2. 存檔時最後狀態 (原調、變調、原速、變更後最後BPM、開頭切齊、分離模式、排序)

      saved: {

        tempo: {

          originalBpm: origBpm,

          lastModifiedBpm: curBpm,

          targetBpm: curBpm,

          tempoRatio: origBpm > 0 ? Number((curBpm / origBpm).toFixed(4)) : 1.0

        },

        pitch: {

          originalKey: origKey,

          originalKeyDisplayName: origKeyDisplay,

          targetKey: curPitch === 0 ? origKeyDisplay : this.calcTransposedKey(origKey, curPitch),

          pitchShiftSemitones: curPitch

        },

        leadTrim: {

          isLeadTrimmed: isLeadTrimmed,

          leadTrimSec: leadTrimSec

        },

        separationMode: currentMode,

        trackOrder: trackOrder

      },

      // 3. 各軌道詳細編輯狀態 (音量、Pan、靜音、獨奏、反相、微調毫秒、切割區塊)

      trackStates,

      // 向後相容頂層欄位

      originalBpm: origBpm,

      targetBpm: curBpm,

      currentBpm: curBpm,

      appliedTempoRatio: origBpm > 0 ? Number((curBpm / origBpm).toFixed(4)) : 1.0,

      pitchShift: curPitch,

      appliedPitchShift: this.currentJob?.currentPitchShift ?? curPitch,

      detectedKey: origKey,

      detectedKeyDisplayName: origKeyDisplay,

      leadTrimSec: leadTrimSec,

      isLeadTrimmed: isLeadTrimmed,

      separationMode: currentMode,

      trackOrder: trackOrder

    };

  }



  async saveCurrentProject(silent = false) {

    if (!this.currentJob) return;



    const sliderPitch = this.pitchShiftSlider ? parseInt(this.pitchShiftSlider.value, 10) : 0;

    const appliedPitch = this.currentJob.currentPitchShift || 0;

    const sliderBpm = this.tempoSlider ? parseInt(this.tempoSlider.value, 10) : (this.originalBpm || 120);

    const appliedBpm = Math.round(this.currentBpm || this.currentJob.targetBpm || this.originalBpm || 120);



    // 若使用者調整了拍速滑桿但尚未套用，提示使用者

    if (sliderBpm && sliderBpm > 20 && sliderBpm !== appliedBpm) {

      const confirmApply = confirm(`檢測到您調整了拍速 (${sliderBpm} BPM) 但尚未點擊「⚡ 套用新拍速」。\n\n是否立即執行 21 軌時間軸變速並儲存？\n(按「確定」立即套用變速；按「取消」將只儲存當前已生效狀態)`);

      if (confirmApply) {

        await this.applyTempoShift(sliderBpm);

      }

    }



    if (sliderPitch !== appliedPitch) {

      const confirmApply = confirm(`檢測到您調整了音高 (${sliderPitch > 0 ? "+" + sliderPitch : sliderPitch} 半音) 但尚未點擊「⚡ 套用變調」。\n\n是否立即執行變調並儲存？\n(按「確定」立即套用神經變調；按「取消」將只儲存當前已生效狀態)`);

      if (confirmApply) {

        await this.applyPitchShift(sliderPitch);

      }

    }



    if (sliderBpm !== appliedBpm) {

      const confirmApplyBpm = confirm(`檢測到您調整了拍速 (${sliderBpm} BPM) 但尚未點擊「⚡ 套用新拍速」。\n\n是否立即執行變速並儲存？\n(按「確定」立即套用時間軸變速；按「取消」將只儲存當前已生效狀態)`);

      if (confirmApplyBpm) {

        await this.applyTempoShift(sliderBpm);

      }

    }



    const btn = this.btnSaveProject;

    const oldText = btn ? btn.textContent : "💾 儲存專案";

    if (btn) {

      btn.textContent = "⏳ 儲存中...";

      btn.disabled = true;

    }



    try {

      const currentTrackStates = this.collectTrackStates();

      const resp = await fetch(`/api/projects/${this.currentJob.jobId}/save-state`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify(currentTrackStates)

      });

      const data = await resp.json();

      if (!resp.ok || !data.success) throw new Error("儲存失敗");



      this.currentJob.projectState = currentTrackStates;

      if (btn) {

        btn.textContent = "✅ 已儲存";

        setTimeout(() => {

          btn.textContent = "💾 儲存專案";

          btn.disabled = false;

        }, 1200);

      }

    } catch (err) {

      alert("儲存專案失敗: " + err.message);

      if (btn) {

        btn.textContent = oldText;

        btn.disabled = false;

      }

    }

  }



  async executeSaveAsProject() {

    if (!this.currentJob) return;

    const inputName = this.saveAsProjectNameInput ? this.saveAsProjectNameInput.value.trim() : "";

    const newProjectName = inputName || `${this.currentJob.originalFileName || "專案"}_副本`;



    this.closeSaveAsModal();

    this.showBusyOverlay(

      "💾 正在另存新專案...",

      `正在建立完整工程副本（含消音與剪輯狀態）：[${newProjectName}]...`,

      40,

      "💾"

    );



    try {

      const currentTrackStates = this.collectTrackStates();

      const resp = await fetch(`/api/projects/${this.currentJob.jobId}/save-as`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({

          newProjectName,

          trackStates: currentTrackStates

        })

      });



      const data = await resp.json();

      if (!resp.ok || !data.success || !data.job) {

        throw new Error(data.error || "另存專案失敗");

      }



      this.updateBusyOverlayProgress(85, "切換至新專案...", `已成功建立 [${data.projectName}]`);

      

      // 切換至新專案 (保留剪輯狀態)

      this.currentJob = data.job;

      this.currentJob.projectState = currentTrackStates;



      // 更新進度條與頂部標題

      if (this.progressTitleText) {

        this.progressTitleText.textContent = `當前專案: ${data.projectName} (ID: ${data.jobId})`;

      }



      // 重新整理歷史紀錄列表

      if (typeof this.renderHistoryList === "function") {

        await this.renderHistoryList();

      }



      await new Promise(r => setTimeout(r, 400));

      alert(`✅ 專案已成功另存為：\n【${data.projectName}】\n\n所有剪輯消音片段已 100% 寫入磁碟並持久保存！\n歷史紀錄列表已同步更新。`);

    } catch (err) {

      alert("另存專案失敗: " + err.message);

    } finally {

      this.hideBusyOverlay();

    }

  }



  formatTime(sec) {

    const mins = Math.floor(sec / 60);

    const rem = sec % 60;

    return `${String(mins).padStart(2, "0")}:${rem.toFixed(3).padStart(6, "0")}`;

  }



  // ============================================================

  // 🎧 音源即時試聽播放器 (Pre-listen Player)

  // ============================================================

  initSourcePreviewEvents() {

    if (!this.previewAudioElement) return;



    if (this.btnPreviewPlay) {

      this.btnPreviewPlay.addEventListener("click", () => {

        if (this.previewAudioElement.paused) {

          if (this.isPlaying) this.pausePlayback();

          this.previewAudioElement.play().catch(err => {

            console.warn("試聽播放被瀏覽器限制或格式錯誤:", err);

          });

        } else {

          this.previewAudioElement.pause();

        }

      });

    }



    this.previewAudioElement.addEventListener("play", () => {

      if (this.btnPreviewPlay) {

        this.btnPreviewPlay.textContent = "⏸ 暫停";

        this.btnPreviewPlay.classList.add("playing");

      }

    });



    this.previewAudioElement.addEventListener("pause", () => {

      if (this.btnPreviewPlay) {

        this.btnPreviewPlay.textContent = "▶ 播放試聽";

        this.btnPreviewPlay.classList.remove("playing");

      }

    });



    this.previewAudioElement.addEventListener("ended", () => {

      if (this.btnPreviewPlay) {

        this.btnPreviewPlay.textContent = "▶ 播放試聽";

        this.btnPreviewPlay.classList.remove("playing");

      }

      if (this.previewScrubber) this.previewScrubber.value = 0;

    });



    this.previewAudioElement.addEventListener("timeupdate", () => {

      const cur = this.previewAudioElement.currentTime || 0;

      const dur = this.previewAudioElement.duration || 0;

      if (this.previewTimeText && dur > 0) {

        this.previewTimeText.textContent = `${this.formatShortTime(cur)} / ${this.formatShortTime(dur)}`;

      }

      if (this.previewScrubber && dur > 0 && !this.isPreviewScrubbing) {

        this.previewScrubber.value = (cur / dur) * 100;

      }

    });



    this.previewAudioElement.addEventListener("loadedmetadata", () => {

      const dur = this.previewAudioElement.duration || 0;

      if (this.previewTimeText) {

        this.previewTimeText.textContent = `00:00 / ${this.formatShortTime(dur)}`;

      }

      if (this.previewScrubber) this.previewScrubber.value = 0;

    });



    if (this.previewScrubber) {

      this.previewScrubber.addEventListener("input", () => {

        this.isPreviewScrubbing = true;

      });

      this.previewScrubber.addEventListener("change", (e) => {

        const dur = this.previewAudioElement.duration || 0;

        if (dur > 0) {

          const targetSec = (parseFloat(e.target.value) / 100) * dur;

          this.previewAudioElement.currentTime = targetSec;

        }

        this.isPreviewScrubbing = false;

      });

    }



    if (this.previewVolume) {

      this.previewVolume.addEventListener("input", (e) => {

        const val = parseFloat(e.target.value);

        this.previewAudioElement.volume = val;

        if (this.previewMuteIcon) {

          this.previewMuteIcon.textContent = val === 0 ? "🔇" : "🔊";

        }

      });

    }



    if (this.previewMuteIcon) {

      this.previewMuteIcon.addEventListener("click", () => {

        if (this.previewAudioElement.volume > 0) {

          this.previewLastVolume = this.previewAudioElement.volume;

          this.previewAudioElement.volume = 0;

          if (this.previewVolume) this.previewVolume.value = 0;

          this.previewMuteIcon.textContent = "🔇";

        } else {

          const restore = this.previewLastVolume || 0.9;

          this.previewAudioElement.volume = restore;

          if (this.previewVolume) this.previewVolume.value = restore;

          this.previewMuteIcon.textContent = "🔊";

        }

      });

    }

  }



  formatShortTime(sec) {

    if (!sec || isNaN(sec)) return "00:00";

    const m = Math.floor(sec / 60);

    const s = Math.floor(sec % 60);

    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;

  }



  loadSourcePreview(url, name) {

    if (!this.audioPreviewCard || !this.previewAudioElement) return;

    if (this.currentPreviewUrl && this.currentPreviewUrl.startsWith("blob:")) {

      try { URL.revokeObjectURL(this.currentPreviewUrl); } catch { }

    }

    this.currentPreviewUrl = url;

    this.previewAudioElement.src = url;

    this.previewAudioElement.load();

    if (this.previewFileName) this.previewFileName.textContent = name;

    this.audioPreviewCard.style.display = "flex";

    if (this.btnPreviewPlay) {

      this.btnPreviewPlay.textContent = "▶ 播放試聽";

      this.btnPreviewPlay.classList.remove("playing");

    }

  }



  showToast(msg) {

    let t = document.getElementById("dawToast");

    if (!t) {

      t = document.createElement("div");

      t.id = "dawToast";

      t.style.cssText = "position:fixed; bottom:24px; right:24px; background:#0f172a; color:#38bdf8; border:1px solid #0284c7; padding:12px 20px; border-radius:8px; box-shadow:0 8px 24px rgba(0,0,0,0.6); font-size:14px; font-weight:700; z-index:99999; transition:all 0.3s ease; opacity:0; transform:translateY(10px); pointer-events:none;";

      document.body.appendChild(t);

    }

    t.innerHTML = msg;

    t.style.opacity = "1";

    t.style.transform = "translateY(0)";

    clearTimeout(this._toastTimer);

    this._toastTimer = setTimeout(() => {

      t.style.opacity = "0";

      t.style.transform = "translateY(10px)";

    }, 2800);

  }



  initTrimWaveformInteractions() {

    const canvas = this.trimWaveformCanvas;

    if (!canvas) return;



    const handlePointer = (e) => {

      const rect = canvas.getBoundingClientRect();

      const clientX = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 0);

      const x = Math.max(0, Math.min(rect.width, clientX - rect.left));

      const viewSec = this.trimMaxViewSec || 6.0;

      const sec = (x / rect.width) * viewSec;

      this.setTrimCutSec(sec, null);

    };



    canvas.addEventListener("mousedown", (e) => {

      this.isDraggingTrim = true;

      handlePointer(e);

    });



    window.addEventListener("mousemove", (e) => {

      if (this.isDraggingTrim) {

        handlePointer(e);

      }

    });



    window.addEventListener("mouseup", () => {

      if (this.isDraggingTrim) {

        this.isDraggingTrim = false;

      }

    });



    canvas.addEventListener("touchstart", (e) => {

      if (e.touches.length > 0) {

        this.isDraggingTrim = true;

        handlePointer(e.touches[0]);

      }

    }, { passive: true });



    window.addEventListener("touchmove", (e) => {

      if (this.isDraggingTrim && e.touches.length > 0) {

        handlePointer(e.touches[0]);

      }

    }, { passive: true });



    window.addEventListener("touchend", () => {

      this.isDraggingTrim = false;

    });

  }



  initTrimPresetControls() {

    if (this.trimPresetButtons) {

      const btns = this.trimPresetButtons.querySelectorAll(".trim-preset-btn");

      btns.forEach((btn) => {

        btn.addEventListener("click", () => {

          const preset = btn.dataset.preset;

          const bpm = this.getCurrentBpm() || 120;

          const beatSec = 60.0 / bpm;

          let cut = 0;



          switch (preset) {

            case "tight":

              cut = Math.max(0, this.detectedOnsetSec - 0.015);

              break;

            case "half":

              cut = Math.max(0, this.detectedOnsetSec - 0.5 * beatSec);

              if (this.selCountInPickup) {

                this.selCountInPickup.value = "0.5";

                localStorage.setItem("stemforge_countin_pickup", "0.5");

              }

              break;

            case "1beat":

              cut = Math.max(0, this.detectedOnsetSec - 1.0 * beatSec);

              if (this.selCountInPickup) {

                this.selCountInPickup.value = "1";

                localStorage.setItem("stemforge_countin_pickup", "1");

              }

              break;

            case "2beats":

              cut = Math.max(0, this.detectedOnsetSec - 2.0 * beatSec);

              if (this.selCountInPickup) {

                this.selCountInPickup.value = "2";

                localStorage.setItem("stemforge_countin_pickup", "2");

              }

              break;

            case "1bar":

              cut = Math.max(0, this.detectedOnsetSec - 4.0 * beatSec);

              if (this.selCountInPickup) {

                this.selCountInPickup.value = "0";

                localStorage.setItem("stemforge_countin_pickup", "0");

              }

              break;

            default:

              cut = this.detectedOnsetSec;

          }



          this.setTrimCutSec(cut, preset);

        });

      });

    }



    if (this.btnNudgeTrimM50) {

      this.btnNudgeTrimM50.addEventListener("click", () => this.setTrimCutSec(this.currentTrimCutSec - 0.050));

    }

    if (this.btnNudgeTrimM10) {

      this.btnNudgeTrimM10.addEventListener("click", () => this.setTrimCutSec(this.currentTrimCutSec - 0.010));

    }

    if (this.btnNudgeTrimP10) {

      this.btnNudgeTrimP10.addEventListener("click", () => this.setTrimCutSec(this.currentTrimCutSec + 0.010));

    }

    if (this.btnNudgeTrimP50) {

      this.btnNudgeTrimP50.addEventListener("click", () => this.setTrimCutSec(this.currentTrimCutSec + 0.050));

    }



    if (this.trimManualInput) {

      this.trimManualInput.addEventListener("input", (e) => {

        const v = parseFloat(e.target.value);

        if (!isNaN(v)) {

          this.setTrimCutSec(v, null);

        }

      });

    }



    if (this.btnAuditionTrim) {

      this.btnAuditionTrim.addEventListener("click", () => this.toggleTrimAudition());

    }

  }



  updateTrimWaveformHeader() {

    const lbl = document.getElementById("trimWaveformHeaderLabel");

    if (lbl) {

      const secStr = (this.trimMaxViewSec || 6.0).toFixed(1);

      lbl.textContent = `前奏波形視覺放大 (前 ${secStr} 秒) — 可直接點擊波形調整起點：`;

    }

  }



  setTrimCutSec(sec, presetName = null) {

    if (sec > (this.trimMaxViewSec || 6.0)) {

      this.trimMaxViewSec = Math.min(this.durationSec || 60.0, Math.ceil((sec + 2.5) * 2) / 2);

      this.updateTrimWaveformHeader();

    }

    const maxView = this.trimMaxViewSec || 6.0;

    this.currentTrimCutSec = Math.max(0, Math.min(maxView, Math.round(sec * 1000) / 1000));



    if (this.trimManualInput) {

      this.trimManualInput.value = this.currentTrimCutSec.toFixed(3);

    }



    if (this.trimPresetButtons) {

      const btns = this.trimPresetButtons.querySelectorAll(".trim-preset-btn");

      btns.forEach((btn) => {

        if (presetName && btn.dataset.preset === presetName) {

          btn.classList.add("active");

        } else if (!presetName) {

          btn.classList.remove("active");

        }

      });

    }



    this.drawTrimWaveform();

  }



  drawTrimWaveform() {

    const canvas = this.trimWaveformCanvas;

    if (!canvas) return;



    const parentW = canvas.parentElement ? canvas.parentElement.clientWidth : 630;

    const width = parentW > 0 ? parentW : 630;

    const height = 95;



    const dpr = window.devicePixelRatio || 1;

    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {

      canvas.width = Math.floor(width * dpr);

      canvas.height = Math.floor(height * dpr);

    }



    const ctx = canvas.getContext("2d");

    ctx.save();

    ctx.scale(dpr, dpr);



    // Background

    ctx.fillStyle = "#070a12";

    ctx.fillRect(0, 0, width, height);



    const viewSec = this.trimMaxViewSec || 6.0;



    // 自適應時間軸刻度與標籤間距

    let gridStep = 0.5;

    let labelStep = 1.0;

    if (viewSec > 25) {

      gridStep = 2.0;

      labelStep = 5.0;

    } else if (viewSec > 12) {

      gridStep = 1.0;

      labelStep = 2.0;

    } else if (viewSec > 6) {

      gridStep = 0.5;

      labelStep = 1.0;

    } else {

      gridStep = 0.5;

      labelStep = 0.5;

    }



    ctx.lineWidth = 1;

    ctx.font = "10px Consolas, monospace";

    for (let s = gridStep; s <= viewSec; s += gridStep) {

      const x = (s / viewSec) * width;

      const isMajor = Math.abs(Math.round(s / labelStep) * labelStep - s) < 0.01;

      ctx.strokeStyle = isMajor ? "rgba(148, 163, 184, 0.35)" : "rgba(148, 163, 184, 0.12)";

      ctx.beginPath();

      ctx.moveTo(x, 0);

      ctx.lineTo(x, height);

      ctx.stroke();



      if (isMajor) {

        ctx.fillStyle = "#94a3b8";

        ctx.textAlign = "center";

        const labelText = s % 1 === 0 ? `${s.toFixed(0)}s` : `${s.toFixed(1)}s`;

        ctx.fillText(labelText, x, height - 6);

      }

    }



    // Draw composite waveform from active stems

    if (this.tracks && this.tracks.length > 0) {

      const sampleRate = this.tracks[0].audioBuffer.sampleRate || 44100;

      const maxSamples = Math.floor(viewSec * sampleRate);



      const numCols = Math.floor(width);

      const peaks = new Float32Array(numCols);

      const samplesPerPixel = maxSamples / numCols;



      for (const t of this.tracks) {

        if (!t.audioBuffer || t.hiddenByTree || t.meta?.isOriginalReference) continue;

        const ch0 = t.audioBuffer.getChannelData(0);

        const ch1 = t.audioBuffer.numberOfChannels > 1 ? t.audioBuffer.getChannelData(1) : ch0;

        const trackLen = Math.min(ch0.length, maxSamples);



        for (let col = 0; col < numCols; col++) {

          const start = Math.floor(col * samplesPerPixel);

          const end = Math.min(Math.floor((col + 1) * samplesPerPixel), trackLen);

          if (start >= trackLen) break;



          let maxVal = 0;

          const step = Math.max(1, Math.floor((end - start) / 8));

          for (let idx = start; idx < end; idx += step) {

            const v = Math.max(Math.abs(ch0[idx]), Math.abs(ch1[idx]));

            if (v > maxVal) maxVal = v;

          }

          if (maxVal > peaks[col]) peaks[col] = maxVal;

        }

      }



      const midY = (height - 18) / 2 + 6;

      const ampY = (height - 24) / 2;



      ctx.fillStyle = "rgba(56, 189, 248, 0.65)";

      for (let col = 0; col < numCols; col++) {

        const h = Math.max(2, peaks[col] * ampY);

        ctx.fillRect(col, midY - h, 1, h * 2);

      }

    }



    // Draw Trimmed / Muted zone (0 to cutSec)

    const cutSec = this.currentTrimCutSec || 0;

    const cutX = Math.max(0, Math.min(width, (cutSec / viewSec) * width));



    if (cutX > 0) {

      ctx.fillStyle = "rgba(239, 68, 68, 0.18)";

      ctx.fillRect(0, 0, cutX, height);



      ctx.strokeStyle = "rgba(239, 68, 68, 0.15)";

      ctx.lineWidth = 1;

      ctx.beginPath();

      for (let x = -height; x < cutX; x += 12) {

        ctx.moveTo(Math.max(0, x), 0);

        ctx.lineTo(Math.min(cutX, x + height), height);

      }

      ctx.stroke();



      if (cutX > 60) {

        ctx.fillStyle = "rgba(239, 68, 68, 0.85)";

        ctx.font = "bold 9px sans-serif";

        ctx.textAlign = "left";

        ctx.fillText(`✂️ 切除 0s ~ ${cutSec.toFixed(3)}s`, 6, 14);

      }

    }



    // Draw Onset Line (dashed cyan)

    if (this.detectedOnsetSec > 0 && this.detectedOnsetSec <= viewSec) {

      const onsetX = (this.detectedOnsetSec / viewSec) * width;

      ctx.save();

      ctx.strokeStyle = "#38bdf8";

      ctx.lineWidth = 1.5;

      ctx.setLineDash([4, 4]);

      ctx.beginPath();

      ctx.moveTo(onsetX, 0);

      ctx.lineTo(onsetX, height);

      ctx.stroke();

      ctx.restore();



      const labelW = 76;

      const labelX = Math.max(labelW / 2 + 2, Math.min(width - labelW / 2 - 2, onsetX));

      ctx.fillStyle = "#0284c7";

      ctx.beginPath();

      if (ctx.roundRect) ctx.roundRect(labelX - labelW / 2, 18, labelW, 15, 3);

      else ctx.rect(labelX - labelW / 2, 18, labelW, 15);

      ctx.fill();



      ctx.fillStyle = "#ffffff";

      ctx.font = "bold 9px sans-serif";

      ctx.textAlign = "center";

      ctx.fillText(`⚡起音 ${this.detectedOnsetSec.toFixed(3)}s`, labelX, 29);

    }



    // Draw Cut Point Vertical Line (Emerald Green)

    ctx.save();

    ctx.strokeStyle = "#10b981";

    ctx.lineWidth = 2.5;

    ctx.shadowColor = "#10b981";

    ctx.shadowBlur = 8;

    ctx.beginPath();

    ctx.moveTo(cutX, 0);

    ctx.lineTo(cutX, height);

    ctx.stroke();

    ctx.restore();



    // Green Flag Badge at the cut line

    const badgeW = 76;

    const badgeH = 16;

    const badgeX = Math.max(2, Math.min(width - badgeW - 2, cutX - badgeW / 2));

    const badgeY = 2;



    ctx.fillStyle = "#059669";

    ctx.beginPath();

    if (ctx.roundRect) ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 4);

    else ctx.rect(badgeX, badgeY, badgeW, badgeH);

    ctx.fill();



    ctx.fillStyle = "#ffffff";

    ctx.font = "bold 10px Consolas, monospace";

    ctx.textAlign = "center";

    ctx.fillText(`🚩 起點 ${cutSec.toFixed(3)}s`, badgeX + badgeW / 2, badgeY + 12);



    ctx.restore();

  }



  toggleTrimAudition() {

    if (this.isAuditioningTrim) {

      this.stopTrimAudition();

    } else {

      this.startTrimAudition();

    }

  }



  stopTrimAudition() {

    if (this.trimAuditionTimer) {

      clearTimeout(this.trimAuditionTimer);

      this.trimAuditionTimer = null;

    }

    if (this.trimAuditionSources && this.trimAuditionSources.length > 0) {

      for (const src of this.trimAuditionSources) {

        try {

          src.stop();

          src.disconnect();

        } catch (e) {}

      }

      this.trimAuditionSources = [];

    }

    this.isAuditioningTrim = false;

    if (this.btnAuditionTrim) {

      this.btnAuditionTrim.textContent = "🔊 試聽起點 (播 2 秒)";

      this.btnAuditionTrim.style.background = "#0284c7";

    }

  }



  startTrimAudition() {

    if (!this.audioCtx) return;

    if (this.audioCtx.state === "suspended") this.audioCtx.resume();

    if (this.isPlaying) this.pause();



    this.stopTrimAudition();



    const startSec = Math.max(0, this.currentTrimCutSec || 0);

    const auditionDuration = 2.0;



    this.isAuditioningTrim = true;

    if (this.btnAuditionTrim) {

      this.btnAuditionTrim.textContent = "⏹️ 停止試聽";

      this.btnAuditionTrim.style.background = "#dc2626";

    }



    const anySolo = this.tracks.some((t) => t.solo && !t.hiddenByTree);



    for (const t of this.tracks) {

      if (!t.audioBuffer) continue;

      const isAudible = !t.hiddenByTree && (anySolo ? t.solo && !t.mute : !t.mute);

      if (!isAudible) continue;



      const src = this.audioCtx.createBufferSource();

      src.buffer = t.audioBuffer;



      if (t.gainNode) {

        src.connect(t.gainNode);

      } else {

        src.connect(this.audioCtx.destination);

      }



      try {

        src.start(0, startSec, auditionDuration);

        this.trimAuditionSources.push(src);

      } catch (err) {

        console.warn("Audition error:", err);

      }

    }



    this.trimAuditionTimer = setTimeout(() => {

      this.stopTrimAudition();

    }, auditionDuration * 1000 + 50);

  }



  openTrimSilenceModal() {

    if (!this.tracks || this.tracks.length === 0) {

      alert("請先載入或分離一首歌曲！");

      return;

    }

    if (!this.trimSilenceModal) return;



    if (this.isPlaying) this.pause();

    this.stopTrimAudition();



    this.trimSilenceModal.classList.add("active");



    if (this.trimDetectInfo) {

      this.trimDetectInfo.innerHTML = "🔍 正在進行暫態躍變與底噪分析，精確定位首個音符瞬間...";

    }



    setTimeout(() => {

      const onsetSec = this.analyzeAccurateOnset();

      this.detectedOnsetSec = onsetSec;



      const bpm = this.getCurrentBpm() || 120;

      const beatSec = 60.0 / bpm;



      let defaultCut = 0;

      let initialPreset = "tight";

      if (this.leadTrimSec && this.leadTrimSec > 0) {

        defaultCut = this.leadTrimSec;

        initialPreset = null;

      } else {

        defaultCut = Math.max(0, onsetSec - 0.015);

        initialPreset = "tight";

      }



      // 動態設定可視視野 trimMaxViewSec：至少涵蓋起音點後 3 秒，最少 6 秒

      let neededView = onsetSec > 0 ? onsetSec + 3.0 : 6.0;

      if (this.leadTrimSec && this.leadTrimSec > 0) {

        neededView = Math.max(neededView, this.leadTrimSec + 2.5);

      }

      this.trimMaxViewSec = Math.max(6.0, Math.min(this.durationSec || 60.0, Math.ceil(neededView * 2) / 2));

      this.updateTrimWaveformHeader();



      if (this.trimDetectInfo) {

        if (onsetSec > 0.04) {

          this.trimDetectInfo.innerHTML =

            `💡 <strong>高精度躍變起音定位：</strong>首個音符於 <code>${onsetSec.toFixed(3)}s</code> 響起 (BPM: <strong>${bpm}</strong>，每拍 ${(beatSec * 1000).toFixed(0)}ms)<br>` +

            `• <strong>弱起搶拍提示：</strong>若本曲開頭有半拍或末拍搶音進歌，請點下方弱起快捷鍵預留拍數；<br>` +

            `• <strong>可視化起點微調：</strong>可直接點選/拖曳波形綠線，並點擊右方 <strong>[ 🔊 試聽起點 ]</strong> 親耳確認無誤後套用！`;

        } else {

          this.trimDetectInfo.innerHTML =

            `✅ <strong>開頭已極度緊湊！</strong>首個音符在 <code>${onsetSec.toFixed(3)}s</code>，未發現顯著死靜音。<br>` +

            `您仍可直接在下方波形手動微調或預留弱起空間。`;

        }

      }



      this.setTrimCutSec(defaultCut, initialPreset);

    }, 60);

  }



  closeTrimSilenceModal() {

    this.stopTrimAudition();

    if (this.trimSilenceModal) {

      this.trimSilenceModal.classList.remove("active");

    }

  }



  analyzeAccurateOnset() {

    if (!this.tracks || this.tracks.length === 0) return 0;



    const sampleRate = this.tracks[0].audioBuffer.sampleRate || 44100;

    // 支援超長前奏靜音掃描（擴展至 60 秒，涵蓋大於 4 秒、10 秒甚至長錄音）

    const scanSec = Math.min(60.0, this.durationSec || 60.0);

    const hopSize = Math.floor(sampleRate * 0.005); // 5ms 解析度

    const numFrames = Math.floor((scanSec * sampleRate) / hopSize);

    if (numFrames <= 0) return 0;



    const energies = new Float32Array(numFrames);



    // Sum energies across active tracks

    for (const t of this.tracks) {

      if (!t.audioBuffer || t.hiddenByTree || t.meta?.isOriginalReference) continue;

      const ch0 = t.audioBuffer.getChannelData(0);

      const ch1 = t.audioBuffer.numberOfChannels > 1 ? t.audioBuffer.getChannelData(1) : ch0;

      const maxLen = Math.min(ch0.length, Math.floor(scanSec * sampleRate));



      for (let f = 0; f < numFrames; f++) {

        const start = f * hopSize;

        const end = Math.min(start + hopSize, maxLen);

        if (start >= maxLen) break;

        let sumSq = 0;

        let count = 0;

        for (let s = start; s < end; s += 2) {

          const v = Math.max(Math.abs(ch0[s]), Math.abs(ch1[s]));

          sumSq += v * v;

          count++;

        }

        if (count > 0) {

          const rms = Math.sqrt(sumSq / count);

          if (rms > energies[f]) energies[f] = rms;

        }

      }

    }



    // Step 1: 穩健估算安靜底噪基準 (取前 2 秒或前 400 幀中的最小滾動 RMS，防止開頭微小 Pop 聲干擾)

    let minNoiseRms = 1.0;

    const initScanFrames = Math.min(400, numFrames);

    for (let f = 0; f < initScanFrames; f += 5) {

      let localAvg = 0;

      let cnt = 0;

      for (let k = f; k < Math.min(f + 10, initScanFrames); k++) {

        localAvg += energies[k];

        cnt++;

      }

      localAvg /= Math.max(1, cnt);

      if (localAvg < minNoiseRms) minNoiseRms = localAvg;

    }

    const noiseFloor = Math.max(0.0008, Math.min(0.02, minNoiseRms * 2.0));



    // Step 2: 半波整流階躍躍變偵測 (Transient & Energy Jump Detection)

    let detectedSec = 0;

    for (let f = 1; f < numFrames - 3; f++) {

      const delta = energies[f] - energies[f - 1];

      const isAboveNoise = energies[f] > Math.max(noiseFloor * 1.8, 0.003);

      const isJump = delta > Math.max(0.003, noiseFloor * 1.5) || energies[f] > 0.015;

      const isSustained = energies[f + 1] > noiseFloor * 1.2 && energies[f + 2] > noiseFloor * 1.2;



      if (isAboveNoise && isJump && isSustained) {

        detectedSec = f * 0.005;

        break;

      }

    }



    // Step 3: 若前奏為緩慢漸入 (Fade-in / Ambient Pad) 未產生急劇突波，執行第二道平滑門檻偵測

    if (detectedSec === 0) {

      for (let f = 0; f < numFrames - 2; f++) {

        if (energies[f] > Math.max(noiseFloor * 2.5, 0.005) && energies[f + 1] > Math.max(noiseFloor * 2.0, 0.004)) {

          detectedSec = f * 0.005;

          break;

        }

      }

    }



    return Math.round(detectedSec * 1000) / 1000;

  }



  confirmTrimSilence() {

    this.stopTrimAudition();

    this.closeTrimSilenceModal();

    this.applyLeadTrim(this.currentTrimCutSec, true);

  }



  applyLeadTrim(sec, showToast = true) {

    this.leadTrimSec = Math.max(0, sec);

    if (this.btnResetTrim) {

      this.btnResetTrim.disabled = !(this.leadTrimSec > 0);

    }

    if (this.btnAutoTrimSilence) {

      if (this.leadTrimSec > 0) {

        this.btnAutoTrimSilence.innerHTML = `⚡-${this.leadTrimSec.toFixed(2)}s`; this.btnAutoTrimSilence.title = `已切齊開頭靜音 (-${this.leadTrimSec.toFixed(2)}s)，點擊可重新微調`;

        this.btnAutoTrimSilence.style.borderColor = "#10b981";

        this.btnAutoTrimSilence.style.color = "#34d399";

        this.btnAutoTrimSilence.style.background = "rgba(16, 185, 129, 0.15)";

      } else {

        this.btnAutoTrimSilence.innerHTML = `⚡切齊開頭`; this.btnAutoTrimSilence.title = "AI 自動偵測開頭無音訊靜音，智慧對齊第 1 拍";

        this.btnAutoTrimSilence.style.borderColor = "";

        this.btnAutoTrimSilence.style.color = "";

        this.btnAutoTrimSilence.style.background = "";

      }

    }

    this.pauseOffsetSec = 0;

    this.updatePlayheadUi(0);

    this.renderLeadTrimOverlays();



    if (showToast) {

      if (this.leadTrimSec > 0) {

        this.showToast(`✂️ 已自動切齊開頭 ${this.leadTrimSec.toFixed(2)} 秒前置靜音！起點對齊 00:00.000`);

      } else {

        this.showToast(`⟲ 已恢復原始音軌開頭長度`);

      }

    }

  }



  renderLeadTrimOverlays() {

    for (const t of this.tracks) {

      if (!t.rowEl) continue;

      const wrap = t.rowEl.querySelector(".track-waveform-wrap");

      if (!wrap) continue;

      let overlay = wrap.querySelector(".lead-trim-overlay");

      if (this.leadTrimSec > 0 && this.durationSec > 0) {

        if (!overlay) {

          overlay = document.createElement("div");

          overlay.className = "lead-trim-overlay";

          wrap.appendChild(overlay);

        }

        const pct = (this.leadTrimSec / this.durationSec) * 100;

        overlay.style.width = `${pct}%`;

        overlay.title = `🚩 起點對齊 [-${this.leadTrimSec.toFixed(2)}s] (已自動切齊開頭靜音)`;

        const wrapWidth = wrap.clientWidth || 300;

        const pixelWidth = (pct / 100) * wrapWidth;

        if (pixelWidth >= 68) {

          overlay.innerHTML = `<span class="lead-trim-badge">🚩 起點 [-${this.leadTrimSec.toFixed(2)}s]</span>`;

        } else {

          overlay.innerHTML = "";

        }

      } else if (overlay) {

        overlay.remove();

      }

    }

  }



  stopSourcePreview() {

    if (this.previewAudioElement && !this.previewAudioElement.paused) {

      this.previewAudioElement.pause();

    }

  }



  // ==========================================

  // 自訂新增音軌 (Add Custom Track) 模組邏輯

  // ==========================================

  initCustomTrackEvents() {

    const addBtn = this.btnAddCustomTrack || document.getElementById("btnAddCustomTrack");

    if (addBtn) {

      addBtn.addEventListener("click", (e) => {

        e.preventDefault();

        this.openCustomTrackModal();

      });

    }



    const closeBtn = this.btnCloseCustomTrack || document.getElementById("btnCloseCustomTrack");

    if (closeBtn) {

      closeBtn.addEventListener("click", (e) => {

        e.preventDefault();

        this.closeCustomTrackModal();

      });

    }



    const cancelBtn = this.btnCancelCustomTrack || document.getElementById("btnCancelCustomTrack");

    if (cancelBtn) {

      cancelBtn.addEventListener("click", (e) => {

        e.preventDefault();

        this.closeCustomTrackModal();

      });

    }



    const modal = this.customTrackModal || document.getElementById("customTrackModal");

    if (modal) {

      modal.addEventListener("click", (e) => {

        if (e.target === modal) this.closeCustomTrackModal();

      });

    }



    const dropzone = this.customTrackDropzone || document.getElementById("customTrackDropzone");

    const fileInp = this.customTrackFileInput || document.getElementById("customTrackFileInput");

    if (dropzone && fileInp) {

      dropzone.addEventListener("click", () => fileInp.click());

      fileInp.addEventListener("change", (e) => {

        if (e.target.files.length > 0) {

          this.setCustomTrackSelectedFile(e.target.files[0]);

        }

      });

      dropzone.addEventListener("dragover", (e) => {

        e.preventDefault();

        dropzone.style.borderColor = "#c084fc";

        dropzone.style.background = "rgba(168, 85, 247, 0.15)";

      });

      dropzone.addEventListener("dragleave", () => {

        dropzone.style.borderColor = "#a855f7";

        dropzone.style.background = "rgba(168, 85, 247, 0.06)";

      });

      dropzone.addEventListener("drop", (e) => {

        e.preventDefault();

        dropzone.style.borderColor = "#a855f7";

        dropzone.style.background = "rgba(168, 85, 247, 0.06)";

        if (e.dataTransfer && e.dataTransfer.files.length > 0) {

          this.setCustomTrackSelectedFile(e.dataTransfer.files[0]);

        }

      });

    }



    // 拖曳音訊直接放進 DAW mixer container 即刻開啟新增彈窗

    const mixerContainer = this.mixerTracksContainer || document.getElementById("mixerTracksContainer");

    if (mixerContainer) {

      mixerContainer.addEventListener("dragover", (e) => {

        e.preventDefault();

        mixerContainer.classList.add("drag-over-active");

      });

      mixerContainer.addEventListener("dragleave", () => {

        mixerContainer.classList.remove("drag-over-active");

      });

      mixerContainer.addEventListener("drop", (e) => {

        mixerContainer.classList.remove("drag-over-active");

        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {

          e.preventDefault();

          this.openCustomTrackModal(e.dataTransfer.files[0]);

        }

      });

    }



    // 預設調色盤點擊

    document.querySelectorAll(".custom-color-presets .color-dot").forEach((dot) => {

      dot.addEventListener("click", () => {

        const c = dot.dataset.color;

        const colorInp = this.customTrackColorInput || document.getElementById("customTrackColorInput");

        if (c && colorInp) {

          colorInp.value = c;

        }

      });

    });



    const confirmBtn = this.btnConfirmCustomTrack || document.getElementById("btnConfirmCustomTrack");

    if (confirmBtn) {

      confirmBtn.addEventListener("click", (e) => {

        e.preventDefault();

        this.submitCustomTrack();

      });

    }

  }



  setCustomTrackSelectedFile(file) {

    this.selectedCustomFile = file;

    const fileLbl = this.customTrackFileLabel || document.getElementById("customTrackFileLabel");

    if (fileLbl) {

      fileLbl.textContent = `已選擇: ${file.name} (${(file.size / 1048576).toFixed(2)} MB)`;

    }

    const nameInp = this.customTrackNameInput || document.getElementById("customTrackNameInput");

    if (nameInp && !nameInp.value.trim()) {

      nameInp.value = file.name.replace(/\.[^/.]+$/, "");

    }

  }



  openCustomTrackModal(file = null) {

    const modal = this.customTrackModal || document.getElementById("customTrackModal");

    if (!modal) {

      alert("找不到 customTrackModal 彈窗元件");

      return;

    }

    this.selectedCustomFile = null;

    const fileInp = this.customTrackFileInput || document.getElementById("customTrackFileInput");

    if (fileInp) fileInp.value = "";

    const fileLbl = this.customTrackFileLabel || document.getElementById("customTrackFileLabel");

    if (fileLbl) fileLbl.textContent = "點擊此處瀏覽檔案，或將音訊直接拖放到此處";

    const localInp = this.customTrackLocalPathInput || document.getElementById("customTrackLocalPathInput");

    if (localInp) localInp.value = "";

    const nameInp = this.customTrackNameInput || document.getElementById("customTrackNameInput");

    if (nameInp) nameInp.value = "";

    const catSel = this.customTrackCategorySelect || document.getElementById("customTrackCategorySelect");

    if (catSel) catSel.value = "自訂音軌";



    const hintEl = document.getElementById("customTrackProjectHint");

    if (hintEl) {

      if (!this.currentJob) {

        hintEl.style.display = "block";

        hintEl.textContent = "💡 目前尚未載入專案，系統將自動以此音軌為您建立全新多軌 DAW 混音工程！";

      } else {

        hintEl.style.display = "none";

      }

    }



    if (file) {

      this.setCustomTrackSelectedFile(file);

    }



    modal.classList.add("active");

  }



  closeCustomTrackModal() {

    const modal = this.customTrackModal || document.getElementById("customTrackModal");

    if (modal) {

      modal.classList.remove("active");

    }

  }



  async submitCustomTrack() {

    const file = this.selectedCustomFile;

    const localPath = this.customTrackLocalPathInput ? this.customTrackLocalPathInput.value.trim() : "";

    const trackName = this.customTrackNameInput ? this.customTrackNameInput.value.trim() : "";

    const groupCategory = this.customTrackCategorySelect ? this.customTrackCategorySelect.value : "自訂音軌";

    const colorHex = this.customTrackColorInput ? this.customTrackColorInput.value : "#a855f7";



    if (!file && !localPath) {

      alert("請選擇音訊檔案或輸入電腦本機路徑！");

      return;

    }



    this.showBusyOverlay("➕ 正在匯入自訂音軌...", "32-bit SIMD 雙聲道解碼與特徵計算中...", 60, "➕");

    this.closeCustomTrackModal();



    try {

      const formData = new FormData();

      if (file) {

        formData.append("file", file);

      }

      if (localPath) {

        formData.append("localFilePath", localPath);

      }

      if (trackName) {

        formData.append("trackName", trackName);

      }

      formData.append("groupCategory", groupCategory);

      formData.append("colorHex", colorHex);



      const targetJobId = this.currentJob ? this.currentJob.jobId : "new";

      const res = await fetch(`/api/jobs/${targetJobId}/tracks/custom`, {

        method: "POST",

        body: formData

      });



      const d = await res.json();

      if (!res.ok || d.error) {

        throw new Error(d.error || "匯入自訂音軌失敗");

      }



      // 若原先尚未載入專案，直接將全新建立的工程載入 DAW 混音台

      if (!this.currentJob) {

        await this.loadJobIntoMixer(d.job);

        this.showToast(`✨ 已建立全新多軌專案並載入音軌：${d.stem.displayName}`);

        return;

      }



      const stem = d.stem;



      // 下載並解碼該音訊進 WebAudio

      const resAudio = await fetch(`${stem.relativeUrl}?t=${Date.now()}`);

      const buf = await resAudio.arrayBuffer();

      const audioBuffer = await this.audioCtx.decodeAudioData(buf);



      const gainNode = this.audioCtx.createGain();

      const panNode = this.audioCtx.createStereoPanner();

      panNode.connect(gainNode);

      gainNode.connect(this.masterGainNode);



      const trackObj = {

        nodeId: stem.nodeId,

        meta: stem,

        audioBuffer,

        gainNode,

        panNode,

        solo: false,

        mute: false,

        invertPhase: false,

        volume: 1.0,

        pan: 0.0,

        rowEl: null,

        canvas: null,

        playheadEl: null,

        regions: [{

          id: 1,

          startSec: 0,

          endSec: audioBuffer.duration,

          muted: false

        }],

        nextRegionId: 2,

        regionsOverlayEl: null,

        scissorLineEl: null,

        scissorLabelEl: null,

        isCustomTrack: true,

        offsetSec: stem.offsetSeconds || 0.0

      };



      this.tracks.push(trackObj);

      this.renderTrackStrip(trackObj);

      this.renderTrackRegions(trackObj);



      setTimeout(() => {

        this.drawWaveform(trackObj);

      }, 50);



      this.checkedNodeIds.add(stem.nodeId);

      this.updateCheckedTracksCount();

      this.updateTrackGains();



      this.updateTrackOrderButtons();

      this.showToast(`✨ 已成功加入音軌：${stem.displayName}`);

    } catch (err) {

      alert("新增自訂音軌失敗: " + err.message);

    } finally {

      this.hideBusyOverlay();

    }

  }

}



window.addEventListener("DOMContentLoaded", () => {

  window.stemForgeApp = new StemForgeDawApp();

  // 左側面板一鍵收合/展開（筆電獲得最大混音寬度）
  const btnToggleSidebar = document.getElementById("btnToggleSidebar");
  const wsGrid = document.querySelector(".workspace-grid");
  if (btnToggleSidebar && wsGrid) {
    const applySidebarState = (collapsed) => {
      wsGrid.classList.toggle("sidebar-collapsed", collapsed);
      btnToggleSidebar.classList.toggle("collapsed", collapsed);
      btnToggleSidebar.textContent = collapsed ? "▶ 側欄" : "◀ 側欄";
      try { localStorage.setItem("stemforge_sidebar_collapsed", collapsed ? "1" : "0"); } catch {}
      setTimeout(() => {
        if (window.stemForgeApp && Array.isArray(window.stemForgeApp.tracks)) {
          for (const t of window.stemForgeApp.tracks) {
            try { window.stemForgeApp.drawWaveform(t); } catch {}
          }
        }
      }, 200);
    };
    try {
      if (localStorage.getItem("stemforge_sidebar_collapsed") === "1") {
        applySidebarState(true);
      }
    } catch {}
    btnToggleSidebar.addEventListener("click", () => {
      applySidebarState(!wsGrid.classList.contains("sidebar-collapsed"));
    });
  }

  // 支援工具列滑鼠滾輪直接橫向平滑滾動
  const tBar = document.querySelector(".transport-bar");
  if (tBar) {
    tBar.addEventListener("wheel", (e) => {
      if (tBar.scrollWidth > tBar.clientWidth) {
        if (e.deltaY !== 0) {
          tBar.scrollLeft += e.deltaY;
          e.preventDefault();
        }
      }
    }, { passive: false });
  }

  const urlParams = new URLSearchParams(window.location.search);

  const autoLoadId = urlParams.get("load");

  if (autoLoadId) {

    setTimeout(() => {

      window.stemForgeApp.loadHistoryProject(autoLoadId);

    }, 400);

  }

});

