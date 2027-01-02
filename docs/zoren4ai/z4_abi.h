#ifndef Z4_ABI_V1_H
#define Z4_ABI_V1_H

#include <stdint.h>
#include <stddef.h>

#ifdef __cplusplus
extern "C" {
#endif

#define Z4_ABI_VERSION          1u
#define Z4_PLAN_BYTES           256u
#define Z4_ALIGNMENT            64u

#define Z4_KERNEL_GEMV_Q4_Q8    1u
#define Z4_KERNEL_VOXEL_AND     2u
#define Z4_KERNEL_ATTENTION_F32 3u

#define Z4_NUM_STRICT           0u
#define Z4_NUM_CONTRACT_FMA     1u
#define Z4_NUM_APPROX           2u

#define Z4_FEAT_NEON            (1u << 0)
#define Z4_FEAT_FP16            (1u << 1)
#define Z4_FEAT_DOTPROD         (1u << 2)

#define Z4_VOXEL_BYTES          16777216ull

#define Z4_GEMV_M               8192u
#define Z4_GEMV_K               8192u
#define Z4_GEMV_GROUP           32u
#define Z4_GEMV_GROUPS_PER_ROW  (Z4_GEMV_K / (32u * Z4_GEMV_GROUP)) /* 8 */
#define Z4_GEMV_Q4_BYTES        37748736ull /* 36 MiB = 8192 * 8 * 576 B */
#define Z4_GEMV_Q8_BYTES        8704ull     /* 8 * 1088 B */
#define Z4_GEMV_F32_W_BYTES     268435456ull
#define Z4_GEMV_F32_X_BYTES     32768ull
#define Z4_GEMV_OUT_BYTES       32768ull

#define Z4_ATTN_SEQ             4096u
#define Z4_ATTN_DIM             64u
#define Z4_ATTN_MAT_BYTES       (4096ull * 64ull * 4ull) /* 1 MiB */
#define Z4_ATTN_SCRATCH_CAP     16384ull

typedef int32_t z4_status;

enum {
    Z4_OK             = 0,
    Z4_E_NULL         = 1,
    Z4_E_ABI          = 2,
    Z4_E_SIZE         = 3,
    Z4_E_ALIGN        = 4,
    Z4_E_ALIAS        = 5,
    Z4_E_ISA          = 6,
    Z4_E_WORKSPACE    = 7,
    Z4_E_NUMERIC      = 8,
    Z4_E_PLAN         = 9,
    Z4_E_LAYOUT       = 10,
    Z4_E_OVERFLOW     = 11
};

typedef struct {
    const void *data;
    uint64_t bytes;
} z4_ro;

typedef struct {
    void *data;
    uint64_t bytes;
} z4_rw;

typedef struct {
    uint32_t abi_version;
    uint32_t kernel_id;
    uint32_t numeric_mode;
    uint32_t schedule_id;
    uint64_t workspace_cap;
    uint64_t flags;
} z4_options;

typedef struct {
    uint64_t prepare_bytes;
    uint64_t execute_bytes;
    uint64_t persistent_bytes;
    uint32_t alignment;
    uint32_t required_features;
} z4_requirements;

typedef struct {
    uint64_t opaque[32];
} z4_plan;

typedef struct {
    uint8_t packed[32][16];
    uint16_t scale_bits[32];
} z4_q4_group;

typedef struct {
    int8_t values[32][32];
    uint16_t scale_bits[32];
} z4_q8_group;

_Static_assert(sizeof(void *) == 8, "LP64 required");
_Static_assert(sizeof(z4_ro) == 16, "z4_ro ABI");
_Static_assert(sizeof(z4_rw) == 16, "z4_rw ABI");
_Static_assert(sizeof(z4_plan) == 256, "z4_plan ABI");
_Static_assert(sizeof(z4_options) == 32, "options ABI");
_Static_assert(sizeof(z4_requirements) == 32, "requirements ABI");
_Static_assert(sizeof(z4_q4_group) == 576, "Q4 group layout = 9x64B");
_Static_assert(sizeof(z4_q8_group) == 1088, "Q8 group layout");

uint32_t z4_detect_features_v1(void);
const char *z4_status_str_v1(z4_status status);
int64_t z4_ping_v1(int64_t x);

uint32_t z4_voxel_schedule_count_v1(void);
const char *z4_voxel_schedule_name_v1(uint32_t schedule_id);

uint32_t z4_gemv_schedule_count_v1(void);
const char *z4_gemv_schedule_name_v1(uint32_t schedule_id);

uint32_t z4_attention_schedule_count_v1(void);
const char *z4_attention_schedule_name_v1(uint32_t schedule_id);
uint64_t z4_attention_schedule_scratch_v1(uint32_t schedule_id);

z4_status z4_query_v1(
    const z4_options *options,
    z4_requirements *out);

z4_status z4_prepare_voxel_v1(
    z4_plan *plan,
    const z4_options *options);

z4_status z4_exec_voxel_v1(
    const z4_plan *plan,
    const z4_ro *a,
    const z4_ro *b,
    const z4_rw *result_u64,
    const z4_rw *scratch);

z4_status z4_pack_q4_v1(
    const z4_ro *weights_f32,
    const z4_rw *weights_q4);

z4_status z4_pack_q8_v1(
    const z4_ro *input_f32,
    const z4_rw *activation_q8);

z4_status z4_prepare_gemv_v1(
    z4_plan *plan,
    const z4_options *options,
    const z4_ro *weights_q4);

z4_status z4_exec_gemv_v1(
    const z4_plan *plan,
    const z4_ro *activation_q8,
    const z4_rw *output_f32,
    const z4_rw *scratch);

z4_status z4_prepare_attention_v1(
    z4_plan *plan,
    const z4_options *options);

z4_status z4_exec_attention_v1(
    const z4_plan *plan,
    const z4_ro *q,
    const z4_ro *k,
    const z4_ro *v,
    const z4_rw *output,
    const z4_rw *scratch);

#ifdef __cplusplus
}
#endif

#endif
