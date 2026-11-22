# test-case-audit2-cp-runtime-migration-and-measurement-3-small-2 実行Summary

- Task: test-case-audit2-cp-runtime-migration-and-measurement-3-small-2
- Worker: slot-2
- Attempt: ebc000ef-ac7a-4980-b7a7-d2e2571b820f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:44:22.970Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を確認し、世代フェンスの7宣言とポート設定の1宣言を判定した。Staging Caddy設定の7宣言は、実際の設定ファイルが指定された読取範囲外のため、製品経路を照合できず未判定とした。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-10-10-staging-https-config.test.ts|15|未判定|HTTP要求をHTTPSへ転送できないと平文アクセスが残る。テストはテンプレート文字列を検査するが、対象Caddyfileと配備経路は読取範囲外で、実際に使われる設定を確認できない|tests/unit/awop-10-10-staging-https-config.test.ts:7,15; spec/requirements/10-deployment-and-quality.md:67: 未判定
- CASE|tests/unit/awop-10-10-staging-https-config.test.ts|24|未判定|APIとWebの振り分けやパス保持が壊れると同一Originでの操作が失敗し、内部サービスへの誤公開もあり得る。Caddyfileと配備経路が範囲外のため実際の経路を確認できない。近いサービス設定テストは接続先文字列を確認するがルーティング条件までは代替しない|tests/unit/awop-10-10-staging-https-config.test.ts:24; tests/unit/awop-10-11-staging-services-config.test.ts:139; spec/requirements/10-deployment-and-quality.md:63: 未判定
- CASE|tests/unit/awop-10-10-staging-https-config.test.ts|40|残す|ローカル起動時にControl PlaneがWebと同じポートを使うと同時起動やAPI接続が失敗する。サービス設定のテストは別の直接起動コマンドを検査し、package scriptsのdevとstartの変更を検出しない|package.json:12,24; tests/unit/awop-10-10-staging-https-config.test.ts:40; tests/unit/awop-10-11-staging-services-config.test.ts:101,119: 残す
- CASE|tests/unit/awop-10-10-staging-https-config.test.ts|45|未判定|Staging設定の固定ドメイン誤指定や機密値の混入は誤接続または漏えいにつながる。テストの文字列検査には検出限界があり、範囲外のCaddyfileと配備経路を照合できない|tests/unit/awop-10-10-staging-https-config.test.ts:45; spec/requirements/10-deployment-and-quality.md:63,67: 未判定
- CASE|tests/unit/awop-10-10-staging-https-config.test.ts|54|未判定|アクセス制限の設定が失われるとStagingへの不要なアクセスを許す可能性がある。テストは文字列の存在を確認するが、実際のCaddyfileとハンドラの適用順序は読取範囲外で確認できない|tests/unit/awop-10-10-staging-https-config.test.ts:54; spec/requirements/10-deployment-and-quality.md:67: 未判定
- CASE|tests/unit/awop-10-10-staging-https-config.test.ts|60|未判定|Runner APIにブラウザー用Basic認証が適用されると接続できず、IP制限が外れるとアクセス範囲が広がる。対象Caddyfileと配備経路が範囲外で、設定の実際の分岐を確認できない|tests/unit/awop-10-10-staging-https-config.test.ts:60: 未判定
- CASE|tests/unit/awop-10-10-staging-https-config.test.ts|68|未判定|ループバックのヘルスチェック例外が広すぎると認証を迂回でき、狭すぎると配備確認が失敗する。対象Caddyfileと配備経路が範囲外で、例外が実際にどの要求に適用されるか確認できない|tests/unit/awop-10-10-staging-https-config.test.ts:68; spec/requirements/10-deployment-and-quality.md:136: 未判定
- CASE|tests/unit/awop-10-10-staging-https-config.test.ts|79|未判定|固定された全許可CIDRやアクセス制御値の混入を検出する意図があるが、プレースホルダー使用の一部は54行と重複する。実際の設定と値の注入経路が読取範囲外のため、残りの検査の必要性や代替を判定できない。CIDR文字列の不在は実行時の値が狭いことを保証しない|tests/unit/awop-10-10-staging-https-config.test.ts:54,79: 未判定
- CASE|tests/unit/generation-fence.test.ts|37|削除可|現在世代の読取と一致時の受理は実DBの同一Transaction内テストでも確認される。問い合わせ回数と引数の厳密一致は、それ自体が復元後の書込み拒否に必要な観測ではない|tests/unit/generation-fence.test.ts:37; tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts:231,251; src/control-server/persistence/generation-fence.ts:100,221: 削除可
- CASE|tests/unit/generation-fence.test.ts|51|残す|旧世代・未来世代・不正値・現在行欠落や安全整数を超えるDB値を安全に拒否できないと、復元後の古い更新や不正な世代を受理し得る。近い実DBテストは一致・前後の世代を確認するが、不正入力と欠落・範囲外DB値を網羅しない|tests/unit/generation-fence.test.ts:51; tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts:251; src/control-server/persistence/generation-fence.ts:83,100,221; spec/requirements/10-deployment-and-quality.md:124: 残す
- CASE|tests/unit/generation-fence.test.ts|76|削除可|小数入力の拒否自体は51行で確認される。DB照会より前に拒否する順序は、この宣言で示される製品上の状態変更や結果の違いを伴わない|tests/unit/generation-fence.test.ts:51,76; src/control-server/persistence/generation-fence.ts:221: 削除可
- CASE|tests/unit/generation-fence.test.ts|86|削除可|列挙した種別はテストの文字列で、実際のCommand等の製品経路を呼ばない。withGenerationFenceの成功コールバックを種別ごとに繰り返しても製品の書込み種別ごとの接続を証明せず、確認した製品側はassertCurrentGenerationを直接利用する|tests/unit/generation-fence.test.ts:86; src/control-server/persistence/generation-fence.ts:242; src/control-server/task-assignment/queue/queue-repository-operations.ts:629: 削除可
- CASE|tests/unit/generation-fence.test.ts|105|削除可|旧世代でwithGenerationFenceのコールバックを呼ばないことを確認するが、このラッパーの確認できた呼出しはテスト内のみで、製品の書込み経路は別途assertCurrentGenerationを直接使用する。ラッパー内だけの模擬書込みの検査は製品経路の代替にならない|tests/unit/generation-fence.test.ts:105; tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:211; src/control-server/task-assignment/queue/queue-repository-operations.ts:629; src/control-server/persistence/generation-fence.ts:242: 削除可
- CASE|tests/unit/generation-fence.test.ts|120|削除可|安全整数の最大値を受理する検査だが、通常の復元世代は復元ごとに増分され、この値への到達は現実的な運用故障として示されていない。範囲外のDB値を拒否する安全側の検査は51行に残る|tests/unit/generation-fence.test.ts:51,120; src/control-server/persistence/generation-fence.ts:83,179; spec/requirements/10-deployment-and-quality.md:124: 削除可
- CASE|tests/unit/generation-fence.test.ts|129|残す|DB障害が世代拒否と同じメッセージを持つ場合でも同一オブジェクトとして誤認しないことが必要。製品側はエラーの同一性で世代拒否と他の障害を分岐するため、誤分類は障害処理を変える。ラッパー経由のテストだが、共有の読取処理と伝播を検証している|tests/unit/generation-fence.test.ts:129; src/control-server/persistence/generation-fence.ts:7,100,221,242; src/control-server/task-assignment/queue/queue-repository.ts:1455: 残す

## Findings

- 報告（未検証）: 観測: Stagingテストが読むdeployment/staging/Caddyfileは指定されたread_scopeに含まれないため、内容・実際の配備・設定順序を検証していない。
- 報告（未検証）: 提案: 削除可とした世代フェンスの宣言は、記載した既存検査と製品経路を維持する前提で整理できる。テストや製品ファイルの変更は行っていない。
- 報告（未検証）: 未解決: Stagingの7宣言の最終判定には、固定コミットのdeployment/staging/Caddyfileとその配備経路を読取範囲に含める必要がある。
- 報告（未検証）: テストは実行していない。依頼に従い、実DB、Staging、実アプリ、外部サービスへの接続は行っていない。

## Follow-up

- Stagingの未判定7宣言を完了するには、固定コミットのdeployment/staging内の設定と配備経路の読取範囲を指定してください。
