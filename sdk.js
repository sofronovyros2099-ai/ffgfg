/* sdk.js — обёртка для Яндекс Игр.
   Работает и без SDK (локально/на GitHub), чтобы проект не падал.

   В проде на Яндекс Играх будет доступен window.YaGames и методы рекламы/плеера.
*/

(function(){
  const state = {
    isReady: false,
    player: null,
    ysdk: null,
    canAds: false
  };

  function log(...a){ console.log("[SDK]", ...a); }

  async function initYandexSDK(){
    if (window.YaGames && typeof window.YaGames.init === "function") {
      try{
        const ysdk = await window.YaGames.init();
        state.ysdk = ysdk;
        state.isReady = true;

        // player может быть недоступен (например, гостевой режим) — пробуем.
        try{
          state.player = await ysdk.getPlayer({ scopes: false });
        }catch(e){
          state.player = null;
          log("Player недоступен:", e?.message || e);
        }

        // реклама
        state.canAds = !!(ysdk.adv && ysdk.adv.showFullscreenAdv);
        log("YSDK ready. Ads:", state.canAds, "Player:", !!state.player);

        return state;
      }catch(e){
        log("Ошибка инициализации YaGames:", e);
      }
    }

    // Заглушка
    state.isReady = true;
    state.ysdk = null;
    state.player = null;
    state.canAds = false;
    log("Работаем без YaGames SDK (заглушка).");
    return state;
  }

  async function getPlayerData(){
    if (!state.player) return null;
    try{
      const data = await state.player.getData();
      return data || null;
    }catch(e){
      log("getData error:", e);
      return null;
    }
  }

  async function setPlayerData(data){
    if (!state.player) return false;
    try{
      await state.player.setData(data, true);
      return true;
    }catch(e){
      log("setData error:", e);
      return false;
    }
  }

  // Interstitial
  function showInterstitial(onClose){
    if (state.ysdk?.adv?.showFullscreenAdv){
      state.ysdk.adv.showFullscreenAdv({
        callbacks: {
          onClose: function(wasShown){
            onClose && onClose(!!wasShown);
          },
          onError: function(err){
            log("FullscreenAdv error:", err);
            onClose && onClose(false);
          }
        }
      });
      return true;
    }
    // Заглушка: просто "как будто показали"
    onClose && onClose(false);
    return false;
  }

  // Rewarded
  function showRewarded(onReward, onClose){
    if (state.ysdk?.adv?.showRewardedVideo){
      state.ysdk.adv.showRewardedVideo({
        callbacks: {
          onRewarded: function(){
            onReward && onReward();
          },
          onClose: function(){
            onClose && onClose(true);
          },
          onError: function(err){
            log("Rewarded error:", err);
            onClose && onClose(false);
          }
        }
      });
      return true;
    }
    // Заглушка: сразу даём награду
    onReward && onReward();
    onClose && onClose(false);
    return false;
  }

  window.YG = {
    init: initYandexSDK,
    getPlayerData,
    setPlayerData,
    showInterstitial,
    showRewarded,
    _state: state
  };
})();