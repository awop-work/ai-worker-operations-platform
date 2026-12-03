# review-ownership-generation-rejection-dec02 実行Summary

- Task: review-ownership-generation-rejection-dec02
- Worker: slot-1
- Attempt: 8b7beaa3-d44a-40b8-a192-cb9fb422f680
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T12:58:10.436Z

## 実行結果

固定版 26d9455 の TypeScript と 81a55d6 の Rust を比較した。通常の設定画面入口では、両者とも保存取引内で世代と権限を再確認する。保存開始時に古い世代または権限と判定された場合、TypeScript の register／unregister は保存取引の失敗後に別取引で拒否監査を試みる一方、Rust の両ハンドラにはその拒否監査の書込みがない。

## 変更Path

- なし

## 検証

- git show / git grep による固定版の対象コードの読取: 実施。競合スケジューリングの実測やテスト実行は行っていない。

## Findings

- 報告（未検証）: 通常の製品入口・TypeScript: [route-implementation.ts]([local path omitted] は登録時に認証と PROJECT_SETTINGS_MANAGE 認可を行い、ブランチ確認後、セッションの actor と restoreGeneration を保存へ渡す。解除も同ファイルの 464〜485 行で認証・認可して渡す。[server-bootstrap.ts]([local path omitted] の製品構成は、それぞれ ownership の register／unregister を呼ぶ。
- 報告（未検証）: TypeScript の保存内再確認: [repository-ownership-repository.ts]([local path omitted] の解除は 888〜892 行、登録は 963〜973 行で、保存取引内の current generation と active PROJECT_ADMIN membership を確認してから、解除の updateMany（921 行）または登録の create（993 行）に進む。[generation-fence.ts]([local path omitted] は現在世代と入力世代の一致を確認する。membership の条件は ownership ファイルの 669〜712 行にある。ここでセッション自体の有効性を再読込するわけではない。
- 報告（未検証）: TypeScript の拒否監査: 保存取引から generation／authorization の拒否が返ると、同ファイルの 559〜591、1025〜1049、1128〜1180 行により、register／unregister は失敗した保存取引とは別の Serializable 取引で REJECT を append する。拒否監査では世代 fence を再実行せず、append 失敗時は AUDIT_FAILED となる。入力準備や製品入口の認証・認可で保存呼出し前に拒否された場合について、この別取引監査は実行されない。
- 報告（未検証）: 通常の製品入口・Rust: [browser_repository_register.rs]([local path omitted] は認証後に一度認可し、ブランチ確認後の保存用 Serializable 取引でも 142〜148 行で再認可してから 164〜171 行で INSERT する。[browser_repository_disable.rs]([local path omitted] は認証後、保存用 Serializable 取引内の 66〜73 行で認可し、132〜140 行で UPDATE する。[browser_roles.rs]([local path omitted] の認可 SQL は、現在世代、active かつ未期限切れの session、active membership、permission 行を照合し、該当行を FOR SHARE で読む。両ハンドラは PROJECT_ADMIN も要求する。
- 報告（未検証）: Rust の拒否監査: 登録は保存時の認可失敗で INSERT と audit 呼出しより前に Denied を返し、解除も認可失敗で disable と audit 呼出しより前に Denied を返す。いずれにも、この世代・権限拒否を別取引で記録する経路は対象ハンドラにない。登録の所有権競合は同一取引内で監査して commit（登録ファイル 172〜180 行）、解除の not-found／safety／ownership conflict は同一取引内で監査して commit（解除ファイル 86〜95、104〜145 行）するため、これらは世代・権限拒否と区別する必要がある。
- 報告（未検証）: 単独利用: TypeScript の公開 register／unregister を直接呼んでも同じ保存内再確認と別取引の拒否監査が働く。ただし registerInTransaction は呼出元の取引内で同じ再確認を行うが、失敗を変換して返すだけで拒否監査用の別取引を開始しない（ownership ファイル 1113〜1127 行）。[project-repository.ts]([local path omitted] の project 作成は、この取引参加型登録を利用する。対象 Rust 実装は BrowserState と HTTP ハンドラに結び付いており、対応する独立した ownership repository API は対象の二つのファイルには示されていない。
- 報告（未検証）: 上記の行番号は指定固定版の内容に基づく。現在の checkout の HEAD は固定版と異なるため、リンク先の現在の行番号は変わっている可能性がある。

## Follow-up

- なし
