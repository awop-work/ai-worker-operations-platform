# migration-oracles-cc-01 実行Summary

- Task: migration-oracles-cc-01
- Worker: slot-3
- Attempt: 143590a1-a1e5-45c9-beca-286e4a5f63c6
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T14:54:06.735Z

## 実行結果

指定された72宣言のうち11件を部分的に照合した。残る61件と、確認済み項目の全分岐・通常入口の接続は未検証のため、監査は完了していない。両指定コミットはローカルに存在する。ファイル変更、テスト実行、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit} と git rev-parse --verify 81a55d6^{commit}: 両コミットを確認。Git は一時キャッシュを作成できない警告を出したが、読み取りコマンドは結果を返した。

## Findings

- 報告（未検証）: ID=1 | 挙動=旧内部限定 | 試験=旧内部限定 | 旧=tests/api/request-impact-analysis.test.ts:79 で JavaScript の依存オブジェクトに read がなければ検証を拒否する | 新=Rust の保存済み結果読み取りは crates/awop-control-plane/src/request_impact_read.rs:190 の関数として実装される | 検査=旧テストは JS の依存オブジェクト構造を検証するものであり、Rust に同じオブジェクト検証を要求する根拠は確認していない
- 報告（未検証）: ID=2 | 挙動=同等 | 試験=対応 | 旧=tests/api/request-impact-analysis.test.ts:50 で NOT_SAVED と STALE を 200 で返し操作を作成しない | 新=crates/awop-control-plane/src/request_impact_read.rs:157 で最新版不一致は STALE、未保存は NOT_SAVED を返す | 検査=crates/awop-control-plane/tests/browser_auth_http.rs:3105 と :3174 が両応答を assert する
- 報告（未検証）: ID=3 | 挙動=未確定 | 試験=一部 | 旧=tests/api/request-impact-analysis.test.ts:63 で他人の Request、別 Project、存在しない Request、認可失効は保存データ読取前に 404 | 新=crates/awop-control-plane/src/request_impact_read.rs:142 と :214 は Project・所有者の照合と認可を行う | 検査=crates/awop-control-plane/tests/browser_auth_http.rs:3094 は未認証の 404 を assert するが、旧テストの4条件と読取前停止の照合は未了
- 報告（未検証）: ID=4 | 挙動=同等 | 試験=一部 | 旧=tests/api/request-impact-analysis.test.ts:72 で欠落、空、重複、余分、無効な query を 400 とし保存結果を読まない | 新=crates/awop-control-plane/src/request_impact_read.rs:24 と :199 は唯一の有効な contractVersionId を要求してから認証・DB 読取に進む | 検査=crates/awop-control-plane/tests/browser_auth_http.rs:3096 は余分な query の 400 を assert する。他の旧分岐の試験は未確認
- 報告（未検証）: ID=5 | 挙動=未確定 | 試験=一部 | 旧=tests/api/request-impact-analysis.test.ts:36 で同一 version の GET を3回繰り返し同じ内容と no-store を返し、分析・変更を行わない | 新=crates/awop-control-plane/src/request_impact_read.rs:134 は保存値を読み、:226 で transaction を完了して no-store を返す | 検査=crates/awop-control-plane/tests/browser_auth_http.rs:3163 は完成結果と no-store を assert する。3回反復と副作用なしの全証明は未確認
- 報告（未検証）: ID=6 | 挙動=同等 | 試験=対応 | 旧=tests/api/request-impact-analysis.test.ts:58 で内部の mapNodeId、repositoryId、metadata を応答から除く | 新=crates/awop-control-plane/src/request_impact_read.rs:116 は公開する impact の5項目と公開結果を明示的に構築する | 検査=crates/awop-control-plane/tests/browser_auth_http.rs:3148 の内部 ID を含む fixture に対し :3166 で公開項目だけの完全な JSON を assert する
- 報告（未検証）: ID=45 | 挙動=未確定 | 試験=一部 | 旧=tests/integration/auth-security.test.ts:147 で CSRF cookie・header 欠落、不一致、他 Origin は固定 403、cookie 保持、revoke なし | 新=crates/awop-control-plane/src/browser.rs:377 は CSRF 不正時に revoke 前に固定 403 を返す | 検査=crates/awop-control-plane/src/auth.rs:284 は CSRF 判定の一部を検証し、tests/browser_auth_http.rs:127 は別の session activity で不正 Origin の 403 を検証する。logout の全4条件と cookie 保持は未確認
- 報告（未検証）: ID=46 | 挙動=未確定 | 試験=未確定 | 旧=tests/integration/auth-security.test.ts:185 で session 欠落時は空の 204 と両 cookie の消去 | 新=crates/awop-control-plane/src/browser.rs:385 は session material がない場合に revoke を飛ばし :398 で 204 と両 cookie 消去を返す | 検査=crates/awop-control-plane/tests/browser_auth_http.rs の logout 成功例 :206 は有効 session を使う。欠落・無効 session の試験は探索未了
- 報告（未検証）: ID=47 | 挙動=同等 | 試験=未確定 | 旧=tests/integration/auth-security.test.ts:197 で revoke 失敗時は空の 503 と cookie 保持 | 新=crates/awop-control-plane/src/browser.rs:390 は revoke エラー時に cookie 設定前に 503 を返す | 検査=crates/awop-control-plane/tests/browser_auth_http.rs:206 の成功例を確認したが、revoke 失敗時の HTTP 試験は探索未了
- 報告（未検証）: ID=48 | 挙動=未確定 | 試験=一部 | 旧=tests/integration/auth-security.test.ts:173 で成功時は空の 204、revoke 1回、両 cookie を所定属性で消去 | 新=crates/awop-control-plane/src/browser.rs:390 は revoke 後に :398 で 204 と両消去 cookie を返す | 検査=crates/awop-control-plane/tests/browser_auth_http.rs:206 は 204、cookie 2個、DB 上の失効を assert する。空 body と個々の cookie 属性は当該箇所で検証していない
- 報告（未検証）: ID=49 | 挙動=未確定 | 試験=未確定 | 旧=tests/integration/auth-security.test.ts:208 で runtime 不可時は空の 503、revoke なし、cookie 保持 | 新=crates/awop-control-plane/src/browser.rs:386 は session lookup エラー時に cookie 設定前の 503 を返すが、旧 runtime 不可と同じ条件の対応は未確認 | 検査=crates/awop-control-plane/tests/browser_auth_http.rs:206 の成功例を確認したが、runtime 不可に対応する試験は探索未了

## Follow-up

- 未照合の ID 7–44、50–72 について、旧 assert、配布版 Rust の通常入口からの実装、Rust 結合試験と共有 fixture を個別に照合する。
- 照合済み項目についても、未確認の分岐、試験範囲、および通常起動への接続を確認する。
