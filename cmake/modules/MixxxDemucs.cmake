# Build only the portable C++17 inference kernels, without upstream's
# -march=native, OpenMP, CLI or test dependencies.
include(FetchContent)
FetchContent_Declare(
  mixxx_demucs_src
  URL https://codeload.github.com/sevagh/demucs.cpp/tar.gz/4edae497a114de1ccb17ac9b4a2b8fc0144714d7
  URL_HASH SHA256=93dcefc32a7993224edcfea9b36e98a793bd90e730a3ed9a21da12b678676eef
  SOURCE_SUBDIR no_cmake
)
FetchContent_Declare(
  mixxx_demucs_eigen
  URL https://gitlab.com/libeigen/eigen/-/archive/dd8c71e62852b2fe429edb6682ac91fd1c578a26/eigen-dd8c71e62852b2fe429edb6682ac91fd1c578a26.tar.gz
  URL_HASH SHA256=e8cbc003b1fa5e0d0d142c58155aaf341f87783d213d31a605a19b2f13d27acc
  SOURCE_SUBDIR no_cmake
)
FetchContent_MakeAvailable(mixxx_demucs_src mixxx_demucs_eigen)
find_program(DEMUCS_PYTHON NAMES python3 python REQUIRED NO_CMAKE_FIND_ROOT_PATH)
set(port "${CMAKE_CURRENT_BINARY_DIR}/demucs-port")
set(prepare "${CMAKE_SOURCE_DIR}/tools/prepare_demucs.py")
set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS "${prepare}")
execute_process(
  COMMAND "${DEMUCS_PYTHON}" "${prepare}" "${mixxx_demucs_src_SOURCE_DIR}/src" "${port}"
  COMMAND_ERROR_IS_FATAL ANY
)
add_library(mixxx-demucs STATIC src/stems/demucsnative.cpp
  "${port}/crosstransformer.cpp" "${port}/dsp.cpp" "${port}/encdec.cpp"
  "${port}/layers.cpp" "${port}/lstm.cpp" "${port}/model_inference.cpp" "${port}/model_load.cpp")
set_target_properties(mixxx-demucs PROPERTIES POSITION_INDEPENDENT_CODE ON
  AUTOMOC OFF CXX_STANDARD 17 CXX_VISIBILITY_PRESET hidden)
target_compile_definitions(mixxx-demucs PRIVATE EIGEN_DONT_PARALLELIZE NDEBUG)
target_include_directories(mixxx-demucs SYSTEM PRIVATE "${port}" "${mixxx_demucs_eigen_SOURCE_DIR}")
target_compile_options(mixxx-demucs PRIVATE -O2 -fexceptions -fno-fast-math -Wno-error)
target_link_libraries(mixxx-lib PRIVATE mixxx-demucs)
