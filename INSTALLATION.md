# Installation Guide

This project is a Java 17 Spring Boot application managed with Maven. The frontend files are plain static HTML, CSS, and JavaScript served by Spring Boot from `src/main/resources/static`.

## Required Software

Install these tools before running the application:

| Software | Required Version | Purpose |
| --- | --- | --- |
| Java JDK | 17 | Compiles and runs the Spring Boot application |
| Apache Maven | 3.8 or newer | Downloads dependencies and builds the JAR |
| Web browser | Current Chrome, Edge, Firefox, or similar | Opens the application UI |

No separate database server is required. The app uses the embedded H2 database dependency from Maven.

## Install Java 17

### Windows

Install one of these Java 17 distributions:

- Eclipse Temurin 17
- Microsoft Build of OpenJDK 17
- Oracle JDK 17

Using Windows Package Manager:

```powershell
winget install EclipseAdoptium.Temurin.17.JDK
```

Or, if you use Chocolatey:

```powershell
choco install temurin17
```

After installation, confirm Java is available:

```powershell
java -version
javac -version
```

Both commands should report version `17`.

If Java is not found, set `JAVA_HOME` to your JDK install directory and add `%JAVA_HOME%\bin` to your `Path`.

Example:

```powershell
$env:JAVA_HOME="C:\Program Files\Eclipse Adoptium\jdk-17"
$env:Path="$env:JAVA_HOME\bin;$env:Path"
```

For a permanent setup, add `JAVA_HOME` and update `Path` from Windows Environment Variables.

## Install Apache Maven

### Windows

Using Windows Package Manager:

```powershell
winget install Apache.Maven
```

Or, if you use Chocolatey:

```powershell
choco install maven
```

Manual installation:

1. Download Apache Maven 3.8 or newer.
2. Extract it to a stable folder, for example:

   ```text
   C:\Program Files\Apache\maven
   ```

3. Add the Maven `bin` directory to your `Path`, for example:

   ```text
   C:\Program Files\Apache\maven\bin
   ```

4. Verify Maven:

   ```powershell
   mvn -version
   ```

The output should show Maven and Java 17.

## Project Setup

Open a terminal in the project directory:

```powershell
cd C:\StorageManagement
```

Download dependencies and compile the project:

```powershell
mvn clean package
```

Maven downloads the Spring Boot, Spring Data JPA, H2, validation, and test dependencies defined in `pom.xml`.

## Application Configuration

The main configuration file is:

```text
src/main/resources/application.properties
```

Current defaults:

| Setting | Value |
| --- | --- |
| Server port | `8080` |
| Database URL | `jdbc:h2:mem:storagedb;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE` |
| Database username | `sa` |
| Database password | empty |
| H2 console | enabled at `/h2-console` |
| Admin username | `admin` |
| Admin password | `admin123` |

Change `app.admin.username` and `app.admin.password` before using this outside local development.
