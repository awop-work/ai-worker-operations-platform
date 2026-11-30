# test-audit-spec-batch-006 実行Summary

- Task: test-audit-spec-batch-006
- Worker: slot-2
- Attempt: 79f7276a-e4ab-4c97-968a-0c67dcd02628
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-11-19T14:53:18.516Z

## 実行結果

静的監査の結果、対象は13件＋5件の計18 test宣言、通常の登録時には実行時テスト18件。ループはテスト登録ではなく各テスト内の複数シナリオを実行する。一次分類はA=18、B=C=D=E=F=U=0。分類は各テスト全体の最も重要な検出価値であり、個々のassertionがすべて固有とは限らない。実行・CI通過は検証していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象2テスト、package.json、tsconfig.local-tools.json、Makefile、.github/workflows/*、関連HTTPSテスト: 宣言・シナリオ・リポジトリ内CI入口を確認。テスト実行なし、pass/fail/skipおよび実行時間は未検証。

## Findings

- 報告（未検証）: 実行入口: package.json:11-13 はTypeScriptをビルドし dist/local-tools/scripts/local/*.test.js を node --test で実行し、tsconfig.local-tools.json:3-7 は両対象を含む。Makefile:57-58,97-98 は local-test と verify から呼ぶ。一方、リポジトリ内の2 workflow（.github/workflows/deploy-staging.yml:3-12,43-50、.github/workflows/deploy-production.yml:3-12,43-50）は deployment test のみを呼び、local:test を呼ばない。対象ファイルだけの変更は記載されたPR pathsにも含まれない。外部CIや手動実行の有無は不明。実行状況と価値は重なり得るが、CI未接続という観察だけでassertion無効や全環境で実行不能とは言えず、全件をDとはしない。
- 報告（未検証）: scripts/local/setup-local-environment.test.ts:84 A: 新規作成で10ファイル、Runner/Web URL、credential名とアクセス権、不要ファイル不在を検査し、再実行で内容不変とtemplate保存を確認する。初期設定と冪等性の複合的な実FS保証。
- 報告（未検証）: scripts/local/setup-local-environment.test.ts:126 A: Control PlaneとRunnerの未変更コピーをローカル設定に変換し、DB URL、placeholder除去、設定保持、元template不変、権限、再検証を確認する。:417は異なるコピー組合せであり、この全結果を代替しない。
- 報告（未検証）: scripts/local/setup-local-environment.test.ts:179 A: WebとControl Planeのorigin不一致を拒否し、既存Web設定を保持する。
- 報告（未検証）: scripts/local/setup-local-environment.test.ts:199 A: DB URLの環境変数参照を解決し実credentialへ同期、権限と再実行時のvalidatedを確認する。
- 報告（未検証）: scripts/local/setup-local-environment.test.ts:246 A: Runner設定欠落を修復し、それ以外の既存ファイルの内容を保ち、再検証する。
- 報告（未検証）: scripts/local/setup-local-environment.test.ts:271 A: 不正なRunner URLを拒否しControl PlaneおよびPostgres設定を書かないことを確認する。
- 報告（未検証）: scripts/local/setup-local-environment.test.ts:287 A: 途中状態を拒否し、既存ファイルを保持して新規Postgres設定とcredentialディレクトリを作らない。
- 報告（未検証）: scripts/local/setup-local-environment.test.ts:306 A: Control Planeがoptをignoreしない場合にcredential作成を拒否し、副作用がないことを確認する。
- 報告（未検証）: scripts/local/setup-local-environment.test.ts:322 A: 1登録内でHTTPS originを3受理（127.0.0.1、localhost、[::1]、いずれもport 3000）し内容不変を確認、3拒否（example.com:3000、127.0.0.1:3001、user情報付き127.0.0.1:3000）。configure-local-https.test.ts:68-85は127.0.0.1のHTTPS維持を一部重複して確認するが、他の入力と拒否は代替しない。
- 報告（未検証）: scripts/local/setup-local-environment.test.ts:345 A: 1登録内の13シナリオでDB設定を拒否しcredential directory不在を確認。入力は不正URL、URLエンコード不正、scheme、host、database名、password欠落、placeholder password、test DB名、test側host・port・user・passwordの不一致、.envと.env.localのURL表記不一致。複数不正時の優先エラーも検査する。内部のvalidateExistingConfigurationを直接呼ぶためCLI全体の無変更保証ではない。
- 報告（未検証）: scripts/local/setup-local-environment.test.ts:379 A: 1登録内で7通り。localhost既定port、IPv6カスタムportとエンコードpasswordを受理・保持し再検証、port表記05432・0・65536、不正文字port、password不一致を拒否し対象ファイル未作成・入力保持を確認する。
- 報告（未検証）: scripts/local/setup-local-environment.test.ts:417 A: コピー対象 [.env.local]、[.env,.env.local] の2通りを1登録内で処理し、作成・再検証・mode 0600を確認。単独の.envとRunnerを扱う:126とは入力が異なる。
- 報告（未検証）: scripts/local/setup-local-environment.test.ts:431 A: credential既存時のコピー対象 []、[.env]、[.env.local]、[.env,.env.local] の4通りを1登録内で拒否し、エラー優先順位、credentialとコピーの内容・mode保持、他ファイル未作成を確認する。
- 報告（未検証）: scripts/local/start-local-web.test.ts:32 A: 実CLI subprocessでHTTPS未準備時の安全な拒否と、不正package JSONに由来する未知エラーの一般化を、終了status・signal・stdout・stderrで検査。configure-local-https.test.ts:49は別CLIなので同一境界の代替ではない。
- 報告（未検証）: scripts/local/start-local-web.test.ts:54 A: HTTP起動コマンドのNext.jsパス・loopback・portとspawn環境、shell無効、実child exit code 7、signal listener片付けを確認。spawn引数の一部は実装詳細だが、公開起動契約と終了伝播を含む。Next.js本体はfixtureであり実際には起動しない。
- 報告（未検証）: scripts/local/start-local-web.test.ts:77 A: 実childへSIGTERMを転送し終了signalを伝播、listenerを片付け、起動失敗でも拒否と片付けを確認する。
- 報告（未検証）: scripts/local/start-local-web.test.ts:93 A: HTTPS設定欠落、相対certificate/key、HTTP originとHTTPS設定の不一致という3入力を1登録内で拒否し、HTTPへの無条件fallbackを防ぐ。:32は未準備のCLI結果だけで残りを代替しない。
- 報告（未検証）: scripts/local/start-local-web.test.ts:111 A: child error eventの詳細を一般化する結果を確認。加えて同期throwされたErrorとError風オブジェクトの2値が同一値として伝播することも検査するが、後者は内部APIの振る舞いで、これ自体を公開契約とは断定しない。
- 報告（未検証）: B/Eの判定には同一入力境界・観測結果・故障を検出する特定の代替が必要。上記の一部assertionに重なりはあるが、テスト全体の代替は確認できない。実境界の費用も実測していないためEとしない。Fの根拠となる廃止契約や到達不能性も確認していない。
- 報告（未検証）: 提示された開始時の直近commit表示は基準 9ce6c95782272b3110f01dba66837512eb1d3738 の先頭と一致するが、実際のHEAD全桁や対象の未コミット差分は検証できていない。後続変更を示す証拠は見ていないが、基準との差分なしとは断定できない。

## Follow-up

- リポジトリ外のCI設定・実行履歴、および現在のHEAD全桁と対象ファイルの基準との差分を確認すれば、実行状況と基準一致の不確実性を解消できる。
