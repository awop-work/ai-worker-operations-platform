# Staging Deploy (Retired)

現在 Staging として使用していた VPS は Production へ昇格したため、この deploy 入口は廃止した。

- develop は CI / Test による開発・検証のみ
- main への merge が Production deploy の入口
- 実 deploy は `deployment/production` を使用する
- この directory の旧 entrypoint は誤配備防止のため fail-closed とする

将来 Staging を再構築する場合は Production とは別環境として新設する。
